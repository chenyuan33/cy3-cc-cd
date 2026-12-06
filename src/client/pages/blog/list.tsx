import { useEffect, useState } from "hono/jsx";
import { PostButton } from "../../components/button";
import { Card } from "../../components/card";
import { SidebarLayout } from "../../components/layout/sidebar";
import { t, tString } from "../../i18n";
import type { blogBasicInfo } from "../../../routes/api/blog";
import { setTitle } from "../../utils/setTitle";
import { Pages } from "../../components/pages";
import { subscribeUrlChange } from "../../utils/urlSearch";
import { A } from "../../components/a";
import { User } from "../../components/user";
import { Time } from "../../components/time";

export const BlogList = () => {
	const [search, setSearch] = useState(location.search);
	useEffect(subscribeUrlChange(setSearch), []);
	const searchParams = new URLSearchParams(search);
	const page = Math.max(parseInt(searchParams.get('page') || '1') || 1, 1);
	const category = searchParams.get('category');
	const [data, setData] = useState<{
		blog: blogBasicInfo[],
		total: number
	} | null>(null);
	const perPage = 20;
	let cancelled = false;
	const reload = async () => {
		const data = await (await fetch(`/api/blog/list?perpage=${perPage}&page=${page}` + (category ? '&category=' + category : ''))).json<{
			blog: blogBasicInfo[],
			total: number
		}>();
		if (!cancelled) {
			setData(data);
		}
	};
	useEffect(() => { reload(); return () => cancelled = true; }, [category, page]);
	const sidebar = <Card>
		<h1>{t('blog.name')}</h1>
		<PostButton href={'/blog/post' + (category ? '?category=' + category : '')} />
	</Card>;
	setTitle(tString('blog.name'));
	if (!data) {
		return <SidebarLayout sidebar={sidebar}>
			<Card>{t('loading')}</Card>
		</SidebarLayout>;
	}
	return <SidebarLayout sidebar={sidebar}>
		{data.blog.length ? data.blog.map(item => <Card key={'blog-item-' + item.id}>
			<A href={'/discussion/' + item.id}>{item.title}</A>
			<br />
			<div style={{ display: 'flex', gap: '20px' }}>
				<User user={item.user} />
				<span>
					<i class='fa-solid fa-clock'></i>
					<Time time={item.created_at} />
				</span>
			</div>
		</Card>) : <Card style={{ display: 'flex', 'justify-content': 'center' }}><h2>{t('nothing')}</h2></Card>}
		<Pages currentPage={page} totalPage={Math.ceil(data.total / perPage)} />
	</SidebarLayout>;
};