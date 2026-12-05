import { useParams } from "@w3cj/ruta";
import { Card } from "../../../components/card";
import { t } from "../../../i18n";
import { NotFound } from "../../error";
import { Time } from "../../../components/time";
import { useRefreshUserDetailLayoutContext } from "./layout";
import { SidebarLayout } from "../../../components/layout/sidebar";
import { InfoList } from "../../../components/infoList";
import { useEffect, useState } from "hono/jsx";
import { MdRender } from "../../../components/md/renderer";
import { useCurrentUser } from "../../../utils/currentUser";
import { getValueMdEditor, MdEditor, setValueMdEditor } from "../../../components/md/editor";
import { toast } from "../../../components/toast";
import { FetchButton } from "../../../components/button";

export const UserDetailHome = () => {
	const id = useParams<'/user/:id/*'>().id;
	const { user, followingCount, followerCount } = useRefreshUserDetailLayoutContext();
	const currentUser = useCurrentUser();
	const [introduction, setIntroduction] = useState<string | null>(null);
	const [editing, setEditing] = useState(false);
	useEffect(() => {
		let cancelled = !id || !user;
		if (!cancelled) {
			(async () => {
				if (!id || !user) {
					return;
				}
				const { result } = await ((await fetch(`/api/user/${user.id}/introduction`)).json<{ result: string | null }>());
				if (!cancelled) {
					setIntroduction(result);
				}
			})();
		}
		return () => cancelled = true;
	}, [user?.id]);
	if (!id || !user) {
		return <NotFound />;
	}
	return <SidebarLayout sidebar={<Card><InfoList items={[
		{ label: t('userInfo.uid'), value: id },
		{ label: t('userInfo.registeredAt'), value: <Time time={user.created_at} /> },
		{ label: t('userInfo.followingCount'), value: followingCount.toString() },
		{ label: t('userInfo.followerCount'), value: followerCount.toString() },
	]} /></Card>}><Card>
		{introduction === null ? <h1>{t('userInfo.introduction.loading')}</h1> : <div>
			<h1>
				{t('userInfo.introduction.name')}
				{currentUser && currentUser.id === user.id ? editing ? <>
					<button onClick={() => {
						setValueMdEditor('introduction-editor', introduction);
						setEditing(false);
					}}>{t('cancel')}</button>
					<FetchButton href='/api/user/introduction' method='put' arg={() => ({ introduction: getValueMdEditor('introduction-editor') })} onSuccess={async () => {
						toast(t('savedSuccessful'), 'success');
						setIntroduction(getValueMdEditor('introduction-editor'));
						setEditing(false);
					}}>{t('save')}</FetchButton>
				</> : <button onClick={() => setEditing(true)}>{t('edit')}</button> : null}
			</h1>
			{!editing ? <MdRender markdown={introduction} /> : <MdEditor id='introduction-editor' initialCode={introduction} />}
		</div>}
	</Card></SidebarLayout>;
};