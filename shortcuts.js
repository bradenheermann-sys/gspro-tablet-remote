const ACTIONS = {};
function add(id,label,key,group='Views',hold=false) { ACTIONS[id]={label,keys:Array.isArray(key)?key:[key],group,hold}; }
add('left','Aim left',37,'Aim',true); add('up','Aim farther',38,'Aim',true); add('reset','Reset aim',65,'Aim'); add('down','Aim closer',40,'Aim',true); add('right','Aim right',39,'Aim',true);
add('club-up','Club up',73,'Play'); add('club-down','Club down',75,'Play'); add('putter','Putter',85,'Play'); add('mulligan','Mulligan',[17,77],'Play'); add('fast','Fast forward',32,'Play',true);
add('grid','Green grid',71); add('heat','Heatmap',89); add('flyover','Flyover',79); add('aim-point','Aim point',114); add('shot','Shot camera',74); add('pin','Pin indicator',80); add('score','Scorecard',84); add('map','Expand map',83); add('ui','Show UI',27); add('shortcuts','Keyboard help',9);
add('tee-left','Tee left',67,'Play'); add('tee-right','Tee right',86,'Play');
add('clip','Clear obstructions',66); add('range','Range finder',82); add('dots','Vertical dots',68);
add('tracer','Clear tracer',112); add('camera-ball','Camera to ball',53); add('hand','Switch hand',78);
add('go-ball','Go to ball',56,'Practice'); add('previous-hole','Previous hole',57,'Practice'); add('next-hole','Next hole',48,'Practice');
add('enter','Enter',13,'Keyboard'); add('backspace','Backspace',8,'Keyboard');
module.exports={ACTIONS};
