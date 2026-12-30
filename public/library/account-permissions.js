export function hasPermission(user, permission) {
  if (user?.role !== 'admin') return false;
  // Older account services returned a role without an explicit grant list.
  return Array.isArray(user.permissions) ? user.permissions.includes(permission) : user.permissions === undefined;
}

// Only the Wiki reader simulates a signed-out user. Account management and
// server-side authorization always use the real session.
const guestKey='ww.wiki.guest-view';
export function readerUser(user){
  if(user?.role==='admin' && user.id!=null){
    try{if(sessionStorage.getItem(guestKey)===String(user.id))return null;}catch{}
  }
  return user;
}

export function setGuestView(user,guest){
  if(user?.role!=='admin'||user.id==null)return false;
  try{
    if(guest)sessionStorage.setItem(guestKey,String(user.id));
    else sessionStorage.removeItem(guestKey);
    return true;
  }catch{return false;}
}
