import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Link, Outlet, useBlocker, useBeforeUnload } from 'react-router';
import { useCallback } from 'react';

function Layout() {
  const [dirty,setDirty]=useState(false);
  const blocker=useBlocker(dirty);
  useBeforeUnload(useCallback((event:BeforeUnloadEvent)=>{if(dirty){event.preventDefault();event.returnValue='';}},[dirty]));
  return h('main',null,
    h('nav',null,h(Link,{to:'/'},'Overview'), ' ', h(Link,{to:'/transactions'},'Transactions')),
    h('label',null,'Draft',h('input',{value:dirty?'edited':'',onChange:()=>setDirty(true)})),
    blocker.state==='blocked'?h('div',{role:'alert'},'Unsaved',h('button',{onClick:()=>blocker.reset()},'Stay'),h('button',{onClick:()=>{setDirty(false);blocker.proceed();}},'Discard')):null,
    h(Outlet));
}
const router=createBrowserRouter([{path:'/',element:h(Layout),children:[
  {index:true,element:h('h1',null,'Overview')},
  {path:'transactions',element:h('h1',null,'Transactions')},
  {path:'*',element:h('h1',null,'Not found')}
]}]);
createRoot(document.getElementById('root')!).render(h(RouterProvider,{router}));
