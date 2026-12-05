import { useEffect, useState } from "hono/jsx";
import type { userInfo } from "../../types";
import { Card } from "../components/card";
import { setTitle } from "../utils/setTitle";
import { t, tString } from "../i18n";
import { User } from "../components/user";

export const AdminList = () => {
	const [data, setData] = useState<userInfo[] | null>(null);
	useEffect(() => {
		let cancelled = false;
		(async () => {
			const dat = await (await fetch('/api/admin-list')).json<userInfo[]>();
			if (!cancelled) {
				setData(dat);
			}
		})();
		return () => cancelled = true;
	}, []);
	if (!data) {
		setTitle(tString('loading') + ' - ' + tString('adminList'));
		return <Card>
			<h1>{t('adminList')}</h1>
			<p>{t('loading')}</p>
		</Card>;
	}
	setTitle(tString('adminList'));
	return <Card>
		<h1>{t('adminList')}</h1>
		<div>{data.map(user => <User user={user} key={user.id} style={{ display: 'block' }} />)}</div>
	</Card>
};