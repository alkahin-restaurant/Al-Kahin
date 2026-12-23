import Photo from './Photo'
export default function Deal({item,fmt,action,onClick,disabled}){
  return <div className="deal">
    <span className="dpic"><Photo item={item}/></span>
    <div><small>🔥 عرض اليوم</small><h3>{item.name}</h3><p><s>{fmt(item.oldPrice)}</s> <b>{fmt(item.price)}</b></p></div>
    <button className="add" disabled={disabled} onClick={onClick}>{action}</button>
  </div>}
