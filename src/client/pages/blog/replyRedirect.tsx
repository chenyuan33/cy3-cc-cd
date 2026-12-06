import { useEffect, useState } from "hono/jsx";
import { Card } from "../../components/card";
import { t } from "../../i18n";
import { navigate, useParams } from "@w3cj/ruta";
import { NotFound } from "../error";

export const BlogReplyRedirect = () => {
	const [data, setData] = useState<{ blog_id: null } | { blog_id: number, page: number } | null>(null), replyId = parseInt(useParams<'/blog/:id'>().id);
	let cancelled = false;
	const loadData = async () => {
		const data = await (await fetch('/api/blog/reply/redirect?id=' + replyId)).json<{ blog_id: null } | { blog_id: number, page: number }>();
		if (!cancelled) {
			setData(data);
		}
	};
	useEffect(() => {
		loadData();
		return () => cancelled = true;
	}, [replyId]);
	if (!data) {
		return <Card><p>{t('loading')}</p></Card>;
	}
	if (!data.blog_id) {
		return <NotFound />;
	}
	navigate('/blog/' + data.blog_id + '?page=' + data.page);
	return null;
};