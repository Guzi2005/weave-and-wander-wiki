import http from 'node:http';
import https from 'node:https';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { once } from 'node:events';
import { ValidationError } from './store.mjs';

const maxBytes = 1024 * 1024;
const forbidden = new BlockList();
for (const [base, bits] of [
  ['0.0.0.0',8], ['10.0.0.0',8], ['100.64.0.0',10], ['127.0.0.0',8],
  ['169.254.0.0',16], ['172.16.0.0',12], ['192.0.0.0',24], ['192.0.2.0',24],
  ['192.88.99.0',24], ['192.168.0.0',16], ['198.18.0.0',15], ['198.51.100.0',24],
  ['203.0.113.0',24], ['224.0.0.0',4], ['240.0.0.0',4],
]) forbidden.addSubnet(base, bits, 'ipv4');
for (const [base,bits] of [['2001::',23], ['2001:db8::',32], ['2002::',16], ['3fff::',20]])
  forbidden.addSubnet(base,bits,'ipv6');
const globalV6 = new BlockList();
globalV6.addSubnet('2000::',3,'ipv6');

function isPublic(address) {
  if (isIP(address) === 4) return !forbidden.check(address,'ipv4');
  return isIP(address) === 6 && globalV6.check(address,'ipv6') && !forbidden.check(address,'ipv6');
}

function extract(buffer, type) {
  const charset = type.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1] || 'utf-8';
  let text = new TextDecoder(charset).decode(buffer);
  if (!type.toLowerCase().startsWith('text/plain')) {
    // Tokenize once, including script and style blocks, to avoid quadratic tag scans.
    const parts = [];
    let offset = 0;
    let skip = '';
    const tags = /<!--|<\/?([a-z][\w:-]*)\b/ig;
    for (let tag; (tag = tags.exec(text));) {
      if (!skip) parts.push(text.slice(offset, tag.index));
      const comment = tag[0] === '<!--';
      const end = text.indexOf(comment ? '-->' : '>',tags.lastIndex);
      offset = end < 0 ? text.length : end + (comment ? 3 : 1);
      tags.lastIndex = offset;
      if (comment) continue;
      const name = tag[1].toLowerCase();
      if (skip && tag[0][1] === '/' && name === skip) skip = '';
      else if (!skip && tag[0][1] !== '/' && ['head','script','style','noscript','template'].includes(name)) skip = name;
      if (!skip && ['p','br','div','li','section','article','tr','h1','h2','h3'].includes(name)) parts.push('\n');
    }
    if (!skip) parts.push(text.slice(offset));
    const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
    text = parts.join('').replace(/&(amp|lt|gt|quot|apos|nbsp|#\d{1,7}|#x[\da-f]{1,6});/gi,(entity,key)=>{
      if (key[0] !== '#') return entities[key.toLowerCase()];
      const value = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2),16) : Number(key.slice(1));
      return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : '';
    });
  }
  return text.replace(/[ \t\r\f]+/g,' ').replace(/\n\s*\n/g,'\n').trim();
}

function getResponse(url, options) {
  const transport = url.protocol === 'https:' ? https : http;
  return new Promise((resolve,reject)=>transport.get(url,options,resolve).once('error',reject));
}

export async function readWebSource(input, {resolve = lookup, request = getResponse, timeoutMs = 12000, binaryImage = false} = {}) {
  const controller = new AbortController();
  const signal = controller.signal;
  const timer = setTimeout(()=>controller.abort(),timeoutMs);
  const deadline = once(signal,'abort').then(()=>{throw new ValidationError('读取网页超时，请粘贴原文');});
  async function read() {
    let url = new URL(input);
    for (let hop = 0; hop <= 4; hop++) {
      if (!['https:','http:'].includes(url.protocol) || url.username || url.password || url.port)
        throw new ValidationError('请输入使用标准端口的公开 HTTP 或 HTTPS 网址');
      const hostname = url.hostname.replace(/^\[|\]$/g,'');
      const literal = isIP(hostname);
      const addresses = literal ? [{address:hostname,family:literal}] : await resolve(hostname,{all:true});
      signal.throwIfAborted();
      if (!addresses.length || addresses.some(({address})=>!isPublic(address)))
        throw new ValidationError('仅支持读取公网地址');
      const chosen = addresses[0];
      // Preserve the hostname for TLS/Host but connect only to the vetted address.
      const res = await request(url,{
        agent:false, autoSelectFamily:false, signal,
        lookup:(_host,options,callback)=>options.all ? callback(null,[chosen]) : callback(null,chosen.address,chosen.family),
        headers:{Accept:binaryImage ? 'image/png, image/jpeg, image/webp, image/gif' : 'text/html, text/plain, application/xhtml+xml','Accept-Encoding':'identity'},
      });
      try {
        if ([301,302,303,307,308].includes(res.statusCode) && res.headers.location) {
          url = new URL(res.headers.location,url);
          continue;
        }
        if (res.statusCode !== 200) throw new ValidationError('网页未返回正文，请粘贴原文');
        const type = res.headers['content-type'] || '';
        if (binaryImage ? !/^image\/(?:png|jpeg|webp|gif)(?:\s*;|$)/i.test(type) : !/^(?:text\/(?:html|plain)|application\/xhtml\+xml)(?:\s*;|$)/i.test(type))
          throw new ValidationError(binaryImage ? '图片网址须直接返回 PNG/JPEG/WebP/GIF' : '仅支持 HTML 网页或纯文本资料');
        const chunks = [];
        let size = 0;
        for await (const chunk of res) {
          size += chunk.length;
          if (size > maxBytes * (binaryImage ? 8 : 1)) throw new ValidationError(binaryImage ? '图片超过 8 MiB' : '网页超过 1 MiB，请粘贴相关段落');
          chunks.push(chunk);
        }
        if (binaryImage) return {bytes: Buffer.concat(chunks), mime: type.split(';')[0].trim().toLowerCase()};
        const text = extract(Buffer.concat(chunks),type);
        if (!text) throw new ValidationError('没有提取到网页正文，请粘贴原文');
        return text;
      } finally {res.destroy();}
    }
    throw new ValidationError('网页跳转次数过多，请粘贴原文');
  }
  try {return await Promise.race([read(),deadline]);}
  catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError('网页读取失败，请检查网址或粘贴原文');
  } finally {clearTimeout(timer);}
}
