import { useEffect, useState } from "hono/jsx";
import { PostButton } from "../../components/button";
import { Card } from "../../components/card";
import { t, tString } from "../../i18n";
import type { pasteBasicInfo } from "../../../routes/api/paste";
import { setTitle } from "../../utils/setTitle";
import { Pages } from "../../components/pages";
import { subscribeUrlChange } from "../../utils/urlSearch";
import { User } from "../../components/user";
import { MdRender } from "../../components/md/renderer";
import { Form, FormMdEditor } from "../../components/form";
import { navigate } from "@w3cj/ruta";
import { Time } from "../../components/time";
import { A } from "../../components/a";
import { useCurrentUser } from "../../utils/currentUser";
import { LoginRequired } from "../error";

export const PasteList = () => {
	const currentUser = useCurrentUser();
	const [search, setSearch] = useState(location.search);
	useEffect(subscribeUrlChange(setSearch), []);
	const searchParams = new URLSearchParams(search);
	const page = Math.max(parseInt(searchParams.get('page') || '1') || 1, 1);
	const category = searchParams.get('category');
	const [data, setData] = useState<{
		paste: pasteBasicInfo[],
		total: number
	} | null>(null);
	const perPage = 20;
	useEffect(() => {
		let cancelled = false;
		(async () => {
			const data = await (await fetch(`/api/paste?perpage=${perPage}&page=${page}`)).json<{
				paste: pasteBasicInfo[],
				total: number
			}>();
			if (!cancelled) {
				setData(data);
			}
		})();
		return () => cancelled = true;
	}, [category, page]);
	if (!currentUser) {
		return <LoginRequired />;
	}
	setTitle(tString('paste.name'));
	return <>
		<Card>
			<h1>{t('paste.name')}</h1>
			<Form action='/api/paste' method='post' onSuccess={data => navigate('/paste/' + data.id)}>
				<FormMdEditor id='content' name='content' required />
				<PostButton />
			</Form>
			{data ? null : t('loading')}
		</Card>
		{data ? <>
			{data.paste.length ? data.paste.map(item => <Card key={'paste-item-' + item.id}>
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
						<User user={item.user} />
						<Time time={item.created_at} />
					</div>
					<A href={'/paste/' + item.id}><i class='fa-solid fa-arrow-up-right-from-square'></i></A>
				</div>
				<MdRender markdown={item.content} />
			</Card>) : <Card style={{ display: 'flex', 'justify-content': 'center' }}><h2>{t('nothing')}</h2></Card>}
			<Pages currentPage={page} totalPage={Math.ceil(data.total / perPage)} />
		</> : null}
	</>;
};