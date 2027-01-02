import { useEffect, useState } from "react";

const key = "shopease.saved";
function read() {
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(items)
      ? [...new Set(items.filter(Number.isSafeInteger))]
      : [];
  } catch {
    return [];
  }
}
function useGuestWishlist() {
  const [saved, setSaved] = useState(read);
  const [notice, notify] = useState(null);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    function sync(event) {
      if (event.key === key || event.key === null) {
        setSaved(read());
        notify(null);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(null), 5500);
    return () => clearTimeout(timer);
  }, [notice]);
  function save(ids) {
    setSaved(ids);
    try {
      localStorage.setItem(key, JSON.stringify(ids));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  function toggle(item) {
    const removed = saved.includes(item.id);
    save(removed ? saved.filter((id) => id !== item.id) : [...saved, item.id]);
    notify({ removed, name: item.name, before: saved });
  }
  return {
    saved,
    toggle,
    notice,
    temporary,
    dismiss: () => notify(null),
    undo: () => {
      if (notice) save(notice.before);
      notify(null);
    },
  };
}


import {useCallback, useRef} from "react";
import {accountRequest} from "../../services/accountRequest";

export default function useWishlist(token, expire) {

  const guest=useGuestWishlist();
  const [state,set]=useState({});
  const active=useRef(null);

  const sync = useCallback(function sync(key,item,remove=false) {

    const request={key};
    active.current=request;

    return accountRequest(
        item ? "/wishlist/"+item.id : "/wishlist",
        key,
        undefined,
        item ? (remove?"DELETE":"PUT") : "GET"
      ).then(ids=>{
      if(!Array.isArray(ids)) throw Error();

      if(active.current!==request)return;

      const notice=item ?
        {name:item.name,item,removed:remove} : null;

      set({key,ids,notice});

      if(notice)setTimeout(()=>{
        if(active.current===request)set({key,ids});
      },5000);

    }).catch(e=>{

      if(active.current!==request)return;

      if (e.status === 401) {
        expire();
        return;
      }

      const name="Could not sync. Retry to reload.";

      set(old=>({
        key,
        ids:old.key===key?old.ids:[],
        status:name,
        notice:{error:true,name}
      }));

    }).finally(()=>{ request.done=true; });
  }, [expire]);

  useEffect(()=>{
    if(token)sync(token);
    

    return ()=>{active.current=null};
  },[token,sync]);

  if(state.key && state.key!==token) set({});
  if(!token)return guest;

  const current=state.key===token
    ?state:{status:"Loading wishlist..."};

  const saved=current.ids||[];

  function change(item,remove){
    if(active.current&&!active.current.done)return;
    if(current.status)return sync(token);
    return sync(token,item,remove);
  }

  return {
    saved,
    notice:current.notice,
    status:current.status,
    toggle:item=>change(item,saved.includes(item.id)),
    undo:()=>change(current.notice.item,false),
    retry:()=>sync(token),
    dismiss:()=>set(old=>({...old,notice:null}))
  };
}
