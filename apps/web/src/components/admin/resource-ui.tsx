import { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
export function AdminLayout({title,subtitle,error,children}:{title:string;subtitle:string;error:string;children:React.ReactNode}){return <section className="mx-auto max-w-7xl px-4 py-10"><h1 className="text-3xl font-semibold">{title}</h1><p className="mt-2 text-slate-400">{subtitle}</p>{error?<p className="mt-4 text-sm text-red-300">{error}</p>:null}<div className="mt-6 space-y-6">{children}</div></section>}
export function ConfigForm({onSubmit,children}:{onSubmit(e:FormEvent):void;children:React.ReactNode}){return <Card><CardContent className="grid gap-3 p-5 md:grid-cols-4"><form className="contents" onSubmit={onSubmit}>{children}</form></CardContent></Card>}
export function Save({editing,cancel}:{editing?:string;cancel():void}){return <div className="flex items-end gap-2"><Button type="submit">{editing?'保存修改':'新增'}</Button>{editing?<Button type="button" variant="ghost" onClick={cancel}>取消</Button>:null}</div>}
export function Table({heads,children}:{heads:string[];children:React.ReactNode}){return <Card><CardContent className="overflow-x-auto p-5"><table className="w-full text-left text-sm"><thead className="text-slate-400"><tr>{heads.map(x=><th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{children}</tbody></table></CardContent></Card>}
export function Td({children}:{children:React.ReactNode}){return <td className="p-3">{children}</td>}
