import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, UserPlus } from 'lucide-react';
import Layout from '@/components/layout/Layout';
import { useGroupContext } from '@/contexts/GroupContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Avatar from '@/components/ui/avatar';
import { usePreferences } from '@/contexts/PreferencesContext';

export default function Friends() {
  const navigate = useNavigate(); const { groups, addMemberToGroup } = useGroupContext(); const [name, setName] = useState(''); const [groupId, setGroupId] = useState(groups[0]?.id || '');
  const { t } = usePreferences();
  const people = useMemo(() => Object.values(groups.flatMap(group => group.members.map(member => ({ ...member, groupName: group.name, groupId: group.id }))).reduce<Record<string, {id:string; name:string; groupName:string; groupId:string}>>((result, member) => ({ ...result, [member.name.toLowerCase()]: result[member.name.toLowerCase()] || member }), {})), [groups]);
  const addFriend = (event: React.FormEvent) => { event.preventDefault(); if (!name.trim() || !groupId) return; addMemberToGroup(groupId, name); setName(''); };
  return <Layout title={t('appName')}><div className="collection-page"><section className="collection-page-header"><div className="min-w-0"><h1 className="page-title">{t('friends')}</h1><p className="page-description mt-3 text-muted-foreground">{t('peopleAcrossGroups')}</p></div></section>
    {groups.length ? <form onSubmit={addFriend} className="collection-action-row app-surface-strong grid gap-3 p-4 sm:grid-cols-[1fr_190px_auto]"><Input className="app-input h-11" value={name} onChange={event => setName(event.target.value)} placeholder={t('friendName')} /><Select value={groupId} onValueChange={setGroupId}><SelectTrigger className="app-input h-11"><SelectValue placeholder={t('chooseGroup')} /></SelectTrigger><SelectContent>{groups.map(group => <SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>)}</SelectContent></Select><Button className="app-button-primary h-11 gap-2" type="submit"><UserPlus className="h-4 w-4" />{t('addFriend')}</Button></form> : null}
    {people.length ? <div className="divide-y divide-border app-surface px-5">{people.map(person => <button key={person.id} onClick={() => navigate(`/group/${person.groupId}`)} className="flex w-full items-center gap-3 py-4 text-left"><Avatar name={person.name} className="h-10 w-10" /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{person.name}</p><p className="mt-0.5 truncate text-sm text-muted-foreground">{t('inGroup', { groupName: person.groupName })}</p></div><span className="text-sm text-muted-foreground">{t('viewGroup')}</span></button>)}</div> : <section className="app-surface px-6 py-10 sm:px-10 sm:py-12" aria-labelledby="friends-empty-title"><div className="grid gap-8 sm:grid-cols-[minmax(0,1fr)_max-content] sm:items-end"><div><h2 id="friends-empty-title" className="max-w-md text-2xl font-semibold tracking-tight text-foreground">{t('friendsEmptyTitle')}</h2><p className="mt-3 text-muted-foreground lg:whitespace-nowrap">{t('friendsEmptyBody')}</p><Button onClick={() => navigate('/create-group')} className="app-button-primary mt-6 gap-2"><Plus className="h-4 w-4" />{t('createFirstGroup')}</Button></div><ol className="space-y-3 border-t border-border pt-5 text-sm sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">{[t('firstGroupStepOne'), t('firstGroupStepTwo'), t('firstGroupStepThree')].map((step, index) => <li key={step} className="flex items-start gap-3 text-muted-foreground"><span className="amount grid h-5 w-5 shrink-0 place-items-center rounded-full border border-border text-xs text-foreground">{index + 1}</span><span className="sm:whitespace-nowrap">{step}</span></li>)}</ol></div></section>}
  </div></Layout>;
}
