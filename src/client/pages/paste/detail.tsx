import { useParams } from "@w3cj/ruta";
import { Card } from "../../components/card";
import { t, tString } from "../../i18n";
import { useCurrentUser } from "../../utils/currentUser";
import { setTitle } from "../../utils/setTitle";
import { useEffect, useRef, useState } from "hono/jsx";
import type { pasteInfo } from "../../../routes/api/paste";
import { NotFound } from "../error";
import { subscribeUrlChange } from "../../utils/urlSearch";
import { DeleteButton, DeleteLink, ReplyButton } from "../../components/button";
import { User } from "../../components/user";
import { Time } from "../../components/time";
import { MdRender } from "../../components/md/renderer";
import { Form, FormInput, FormMdEditor } from "../../components/form";
import { permissionAdmin } from "../../../settings";
import { toast } from "../../components/toast";
import { SidebarLayout } from "../../components/layout/sidebar";
import { InfoList } from "../../components/infoList";
import { getValueMdEditor, setValueMdEditor } from "../../components/md/editor";

export const PasteDetail = () => {
	const [search, setSearch] = useState(location.search);
	useEffect(subscribeUrlChange(setSearch), []);
	const currentUser = useCurrentUser(), id = parseInt(useParams<'/paste/:id'>().id);
	const [data, setData] = useState<{ exists: false } | {
		exists: true,
		info: pasteInfo
	} | null>(null);
	let cancelled = false;
	const loadData = async () => {
		const data = await (await fetch(`/api/paste/${id}`)).json<{ exists: false } | {
			exists: true,
			info: pasteInfo
		}>();
		if (!cancelled) {
			setData(data);
		}
	};
	useEffect(() => {
		loadData();
		return () => cancelled = true;
	}, [id]);
	const [editing, setEditing] = useState(false);
	if (!data) {
		setTitle(tString('loading') + ' - ' + tString('paste.name'));
		return <Card>{t('loading')}</Card>;
	}
	if (!data.exists) {
		return <NotFound />;
	}
	setTitle(tString('paste.name'));
	return <Card>
		<div style={{
			position: 'relative',
			top: '-10px',
			left: '-10px',
			width: '100%',
			borderRadius: '10px',
			display: 'flex',
			justifyContent: 'space-between',
			backgroundColor: 'light-dark(lightgray, #333333)',
			padding: '10px'
		}}>
			<div style={{ display: 'flex', gap: '10px' }}>
				<h1 style={{ fontSize: 'medium', margin: 0 }}>{t('paste.name')}</h1>
				<User user={data.info.user} />
				<Time time={data.info.created_at} />
			</div>
			{currentUser && (currentUser.id === 1 || currentUser.id === data.info.user.id) && <div style={{ display: 'flex', gap: '10px' }}>
				{editing ? <a href='javascript:void(0)' onClick={() => {
					setValueMdEditor('content', data.info.content);
					setEditing(false);
				}}>{t('cancel')}</a> : <a href='javascript:void(0)' onClick={() => setEditing(true)}>{t('edit')}</a>}
				<DeleteLink href={'/api/paste/' + id} redirect='/paste' />
			</div>}
		</div>
		{editing ? <>
			<FormMdEditor id='content' height='200px' initialCode={data.info.content} />
			<button onClick={async () => {
				const content = getValueMdEditor('content') ?? '';
				const resp = await fetch('/api/paste/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
				if (resp.ok) {
					setEditing(false);
					setData(data => data && data.exists ? { exists: true, info: { ...data.info, content } } : { exists: false });
					toast(t('savedSuccessful'), 'success');
				} else {
					toast((await resp.json<{ success: false, message: string }>()).message, 'error');
				}
			}}>{t('save')}</button>
		</> :<MdRender markdown={data.info.content} />}
	</Card>;
};