function createLoader(host){
  const badge=document.createElement('span');
  badge.className='demo-loader';
  badge.setAttribute('role','status');
  badge.hidden=true;
  host.append(badge);
  let previous='';
  return (label='',error=false)=>{
    if(previous===label)return;
    previous=label;
    badge.hidden=!label;
    badge.textContent=label;
    badge.classList.toggle('load-error',error);
    host.setAttribute('aria-busy',String(!!label&&!error));
  };
}
