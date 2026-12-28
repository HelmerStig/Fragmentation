// One classification for character galleries and side-by-side comparisons.
function moveGroup(c){
  if(c.paired)return ['DriveImpact','Surge','Deflect','PerfectDeflect','Overload','WallCrush'].includes(c.move)?'Fracture':'Prese';
  if(c.level)return 'Super';
  if(specialWidths[c.move])return 'Special';
  if(/Punch$/.test(c.move))return 'Pugni';
  if(/Kick$/.test(c.move))return 'Calci';
  if(/Block|Hurt|Knock|WakeUp|Dizzy|Grounded/.test(c.move))return 'Difesa e reazioni';
  if(/Intro|Victory|KO|TimeOver/.test(c.move))return 'Incontro';
  return 'Movimento';
}
const moveSections=['Movimento','Difesa e reazioni','Pugni','Calci','Incontro','Prese','Fracture','Special','Super'];
function moveIndex(list,link){
  return moveSections.map(section=>{
    const moves=[...new Set(list.filter(c=>moveGroup(c)===section).map(c=>c.move))];
    if(!moves.length)return '';
    return '<article class="move-index"><h2>'+section+'</h2>'+
      moves.map(id=>link(id,names[id]||id)).join('')+'</article>';
  }).join('');
}
