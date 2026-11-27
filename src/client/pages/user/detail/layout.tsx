import { useParams } from "@w3cj/ruta";
import { useContext, useEffect, useState, type FC, type PropsWithChildren } from "hono/jsx";
import { Card } from "../../../components/card";
import { t, tString } from "../../../i18n";
import { NotFound } from "../../error";
import type { userInfo } from "../../../../types";
import { getDisplayUsernameString, User } from "../../../components/user";
import { TabMenu } from "../../../components/layout/tabMenu";
import { setTitle } from "../../../utils/setTitle";
import { createContext } from "hono/jsx";
import { toast } from "../../../components/toast";
import { useCurrentUser } from "../../../utils/currentUser";

const refreshUserDetailLayoutContext = createContext<{
	user: userInfo | null;
	followingCount: number;
	followerCount: number;
	refresh: () => void;
}>({ user: null, followingCount: NaN, followerCount: NaN, refresh(){} });
export const useRefreshUserDetailLayoutContext = () => useContext(refreshUserDetailLayoutContext);
export const UserDetailLayout: FC<PropsWithChildren<{}>> = ({ children }) => {
	const id = parseInt(useParams<'/user/:id/*'>().id), currentUser = useCurrentUser();
	const [data, setData] = useState<{
		result: userInfo;
		isFollowing: boolean;
		isFollower: number;
		followingCount: number;
		followerCount: number;
	} | { result: null } | null>(null);
	const [doingFollow, setDoingFollow] = useState(false);
	const refresh = async () => setData(await (await fetch(`/api/user/detail/${id}`)).json());
	useEffect(() => {
		if (id) {
			refresh();
		}
	}, [id]);
	if (!id) {
		return <NotFound />
	}
	if (!data) {
		return <Card><h1>{t('loading')}</h1></Card>;
	}
	if (!data.result) {
		return <NotFound />;
	}
	setTitle(tString('user.profile.title', { username: getDisplayUsernameString(data.result) }));
	return <refreshUserDetailLayoutContext.Provider value={{
		user: data.result,
		followingCount: data.followingCount,
		followerCount: data.followerCount,
		refresh
	}}><TabMenu tabs={[
		{ label: t('user.profile.home'), href: `/user/${id}/home`, candidates: [`/user/${id}`] },
		{ label: t('user.profile.feed'), href: `/user/${id}/feed` },
		{ label: t('user.profile.discussion'), href: `/user/${id}/discussion` },
		{ label: t('user.profile.theme'), href: `/user/${id}/theme` },
		{ label: t('user.profile.judgement'), href: `/user/${id}/judgement` },
		{ label: t('user.profile.admin'), href: `/user/${id}/admin` }
	]} title={<Card>
		<h1>
			<User user={data.result} />
			&nbsp;
			{currentUser && currentUser.id !== data.result.id ? <button style={{ color: 'white', backgroundColor: data.isFollowing ? '#bbbbbb' : '#3498db' }} onClick={async () => {
				setDoingFollow(true);
				await fetch(`/api/user/${id}/follow`, { method: data.isFollowing ? 'DELETE' : 'POST' });
				setDoingFollow(false);
				toast(t('operationSuccessful'), 'success');
				refresh();
			}}>
				{doingFollow ? <i class='fa-solid fa-spinner spinner'></i> : null}
				{data.isFollowing ? null : <i class='fa-solid fa-add'></i>}
				{data.isFollowing
					? data.isFollower
						? t('mutualFollow')
						: <span class='hover-display-switcher'>
							<span class='display-on-unhover'>{t('following')}</span>
							<span class='display-on-hover'>{t('unfollow')}</span>
						</span>
					: data.isFollower
						? t('followBack')
						: t('follow')}
			</button> : null}
		</h1>
	</Card>}>{children}</TabMenu></refreshUserDetailLayoutContext.Provider>;
};