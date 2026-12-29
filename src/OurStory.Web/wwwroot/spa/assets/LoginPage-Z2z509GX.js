import{c as o,j as e,U as y,a as j}from"./index-CQ2fcH6W.js";import{e as f,b as t}from"./framework-Hrv5hqW9.js";import{A as g}from"./arrow-right-BjswOcj1.js";/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=o("EyeOff",[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",key:"ct8e1f"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242",key:"151rxh"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",key:"13bj9a"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w=o("Eye",[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const k=o("Lock",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]]);function S(){const[n]=f(),[r,p]=t.useState(!1),[c,a]=t.useState(""),[i,l]=t.useState(!1),x=async d=>{d.preventDefault();const h=new FormData(d.currentTarget);l(!0),a("");try{const s=await j.login(String(h.get("username")).trim(),String(h.get("password")),!0);if(s.ok){const u=n.get("ReturnUrl")??n.get("returnUrl")??"/admin",m=new URL(u,location.origin);location.assign(u.startsWith("/")&&m.origin===location.origin?m.href:"/admin")}else a(s.error??"登录失败，请重试。")}catch(s){a(s instanceof Error?s.message:"登录失败，请稍后重试。")}finally{l(!1)}};return e.jsx("div",{className:"auth-page shore-scene",children:e.jsxs("div",{className:"shore-pane",children:[e.jsx("p",{className:"shore-label",children:"ACCOUNT"}),e.jsx("h1",{children:"管理登录"}),e.jsxs("form",{onSubmit:x,children:[e.jsxs("div",{children:[e.jsx("label",{htmlFor:"account-name",children:"账号"}),e.jsxs("div",{className:"shore-field",children:[e.jsx(y,{}),e.jsx("input",{id:"account-name",name:"username",placeholder:"输入登录名",autoComplete:"username",required:!0})]})]}),e.jsxs("div",{children:[e.jsx("label",{htmlFor:"account-pass",children:"密码"}),e.jsxs("div",{className:"shore-field",children:[e.jsx(k,{}),e.jsx("input",{id:"account-pass",type:r?"text":"password",name:"password",placeholder:"输入密码",autoComplete:"current-password",required:!0}),e.jsx("button",{type:"button",className:"shore-eye","aria-label":r?"隐藏密码":"显示密码",onClick:()=>p(!r),children:r?e.jsx(b,{}):e.jsx(w,{})})]})]}),c&&e.jsx("p",{className:"shore-error",role:"alert",children:c}),e.jsxs("button",{type:"submit",className:"shore-submit",disabled:i,children:[i?"正在登录…":"登录"," ",e.jsx(g,{})]})]})]})})}export{S as default};
