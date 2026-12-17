// Additional playable lanes. Distances are scene metres, with positive x east
// and negative z toward the city. The original bridge height stays in river.js.
export const WILLOW_X=38;
export const WILLOW_LANDING=8.21;
export const WILLOW_WIDTH=1.2;
export const willowHeight=z=>2.13*Math.max(0,1-(z/WILLOW_LANDING)**2);
export const stations=Object.freeze([
  {id:'quays',label:'汴河货栈',caption:'码头系着旧船，往前便是柳桥。',x:15.1,z:9.72,heading:-Math.PI/2},
  {id:'willow',label:'柳桥',caption:'从柳桥看长河，顺对岸走回虹桥。',x:WILLOW_X,z:0,heading:Math.PI/2},
  {id:'story',label:'说书院',caption:'穿过城门，听一段桥头旧事。',x:0,z:-30.1,heading:0},
]);
// Route graph is undirected. Link the old route at outer-turn and inner-turn;
// a look-at marker from one end of the map never walks through a building.
export const joints=Object.freeze([
  {id:'outer-turn',x:0,z:11.754,links:['outer-lane','inner-turn']},
  {id:'outer-lane',x:6.3,z:11.754,links:['outer-turn','outer-quay']},
  {id:'outer-quay',x:6.3,z:9.72,links:['outer-lane','quays']},
  {id:'quays',x:15.1,z:9.72,links:['outer-quay','willow-south']},
  {id:'willow-south',x:WILLOW_X,z:9.72,links:['quays','willow']},
  {id:'willow',x:WILLOW_X,z:0,links:['willow-south','willow-north']},
  {id:'willow-north',x:WILLOW_X,z:-9.72,links:['willow','inner-quay']},
  {id:'inner-quay',x:6.3,z:-9.72,links:['willow-north','inner-lane']},
  {id:'inner-lane',x:6.3,z:-11.754,links:['inner-quay','inner-turn']},
  {id:'inner-turn',x:0,z:-11.754,links:['inner-lane','outer-turn','gate-throat']},
  {id:'gate-throat',x:0,z:-23,links:['inner-turn','court']},
  {id:'court',x:0,z:-26.65,links:['gate-throat','story']},
  {id:'story',x:0,z:-30.1,links:['court']},
]);
const inside=(x,z,x0,x1,z0,z1)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
export function groundE(x,z) {
  const a=Math.abs(z);
  if(Math.abs(x-WILLOW_X)<=WILLOW_WIDTH&&a<=WILLOW_LANDING)return willowHeight(z);
  const quay=inside(x,a,5.18,40.24,8.16,11.67);
  const cross=inside(x,a,.91,6.85,10.69,12.24);
  const approach=inside(x,z,-1.57,1.57,-25.68,-18.56);
  const court=inside(x,z,-4.75,4.63,-32.625,-25.58);
  if(!(quay||cross||approach||court))return null;
  // Shrink the few solid footprints by using physical limits for buildings,
  // and expand prop edges by roughly half the traveler's shoulder width.
  if(inside(x,a,WILLOW_X-2.035,WILLOW_X-1.48,8.33,8.94)
    ||inside(x,a,WILLOW_X+1.48,WILLOW_X+2.035,8.33,8.94)
    ||inside(x,z,2.13,2.75,10.86,11.49)
    ||inside(x,z,15.28,16.04,8.22,9.03)
    ||inside(x,z,.77,1.51,-32.42,-31.68)
    ||inside(x,z,-3.81,-2.41,-31.56,-29.15)
    ||inside(x,z,2.43,4.23,-31.32,-30.29))return null;
  return 0;
}
export const walkE=(x,z)=>groundE(x,z)!==null;
// Edge of the region with the original bridge-and-city camera feel.
export const oldAxis=(x,z)=>Math.abs(x)<=1.278&&z>=-19.3&&z<=18.76;
