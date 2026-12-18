// All amounts in this file are fictional Canadian dollars, months are 1 to 12.
export const scenarios = [
  {id:'bike', title:'Bike repair', expense:'Bike repair', bill:'Subscriptions',
    opening:100, pay:1125, other:2110, cost:100, surprise:420, month:5},
  {id:'move', title:'First move', expense:'Moving van', bill:'Parking',
    opening:250, pay:1490, other:2730, cost:160, surprise:700, month:3},
  {id:'laptop', title:'Broken laptop', expense:'Replacement laptop', bill:'Phone & internet',
    opening:350, pay:980, other:1840, cost:105, surprise:940, month:9},
];
export const limits = {dollars:100000, rate:20, years:50, slider:300};
export const lab = {deposit:24, rate:4, inflation:2, years:10};
