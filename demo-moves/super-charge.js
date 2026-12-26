// The caller supplies the charge clock, including any pre-roll before frame one.
const superCharge=(()=>{
  const key=c=>'charge-'+c.name.toLowerCase()+'-'+c.level;
  const sounds=['kkk','slave'].flatMap(id=>[1,2,3].map(l=>'charge-'+id+'-'+l));
  function player(){
    let node;
    function stop(){
      if(node)node.stop();
      node=null;
    }
    function sync(buffer,bus,ms,speed=1){
      const offset=ms/1000;
      if(!buffer||document.hidden||offset<0||offset>=buffer.duration)return stop();
      if(!node){
        node=bus.context.createBufferSource();
        node.buffer=buffer;
        node.connect(bus);
        node.playbackRate.value=speed;
        node.start(0,offset);
      }else node.playbackRate.value=speed;
    }
    return {sync,stop};
  }
  return {key,sounds,player};
})();
