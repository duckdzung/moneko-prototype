import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, Outlet, useBlocker, useBeforeUnload } from 'react-router';
import { RouterProvider } from 'react-router/dom';

function Shell() {
  const [draft,setDraft] = useState('');
  const [count,setCount] = useState(0);
  const blocker = useBlocker(({currentLocation,nextLocation}) => Boolean(draft) && currentLocation.pathname !== nextLocation.pathname);
  useBeforeUnload(event => { if (draft) { event.preventDefault(); event.returnValue = ''; } });
  return <main>
    <nav><Link to="/">Home</Link> <Link to="/transactions">Transactions</Link> <Link to="/transactions/recurring">Recurring</Link></nav>
    <button onClick={()=>setCount(n=>n+1)}>Increment</button><output aria-label="Count">{count}</output>
    <label>Draft<input value={draft} onChange={e=>setDraft(e.target.value)} /></label>
    {blocker.state === 'blocked' && <section role="alertdialog" aria-label="Discard draft">
      <button onClick={()=>blocker.reset()}>Keep editing</button>
      <button onClick={()=>{setDraft('');blocker.proceed();}}>Discard</button>
    </section>}
    <Outlet/>
  </main>;
}
const router=createBrowserRouter([{path:'/',element:<Shell/>,children:[
  {index:true,element:<h1>Home page</h1>},
  {path:'transactions',element:<h1>Transactions page</h1>},
  {path:'transactions/recurring',element:<h1>Recurring page</h1>},
  {path:'*',element:<h1>Not found</h1>}
]}]);
createRoot(document.getElementById('root')!).render(<RouterProvider router={router}/>);
