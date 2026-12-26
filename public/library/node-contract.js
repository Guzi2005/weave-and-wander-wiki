// Definitions are shared, but an instance belongs to one render. The host owns
// the AbortController, including cancellation while a viewer is loading.
export function defineNode({id,render,mount,recipe}){
  if(typeof id!=='string'||!id.trim()||typeof mount!=='function'||(render!==undefined&&typeof render!=='function'))
    throw new TypeError('无效的节点定义 '+id);
  if(recipe&&(!recipe.schema||!Number.isInteger(recipe.version)||recipe.version<1||
    typeof recipe.write!=='function'||(recipe.read!==undefined&&typeof recipe.read!=='function')))
    throw new TypeError('无效的配方接口 '+id);
  const codec=recipe&&Object.freeze({...recipe});
  return Object.freeze({
    id,recipe:codec,
    create(context={}){
      return Object.freeze({
        render:render&&(()=>render(context)),
        mount({root,signal,onContentChanged}){
          if(!root||!signal)throw new TypeError('节点挂载需要容器和取消信号');
          if(!signal.aborted)return mount({...context,recipe:codec,root,signal,onContentChanged});
        }
      });
    }
  });
}

// Scope registrations to the host so opening the archive never loads the workshop.
export function createNodeRegistry(definitions){
  const entries=new Map();
  for(const definition of definitions){
    if(entries.has(definition.id))throw new Error('节点重复注册 '+definition.id);
    entries.set(definition.id,definition);
  }
  return Object.freeze({get:id=>entries.get(id),list:()=>Array.from(entries.values())});
}

export const nodeV1=Object.freeze({schema:'ww-node-recipe-v1',version:1});
export function nodeSnapshot({id,label,model,parameters}){
  if(!id||!parameters||typeof parameters!=='object'||Array.isArray(parameters))
    throw new TypeError('节点配方缺少编号或参数');
  return {schema:nodeV1.schema,id,label,...(model?{model}:{}),parameters:structuredClone(parameters)};
}
