import { useParams } from "@w3cj/ruta";
import { Card } from "../../../components/card";
import { t } from "../../../i18n";
import { NotFound } from "../../error";
import { Time } from "../../../components/time";
import { useRefreshUserDetailLayoutContext } from "./layout";
import { SidebarLayout } from "../../../components/layout/sidebar";
import { InfoList } from "../../../components/infoList";

export const UserDetailHome = () => {
	const id = useParams<'/user/:id/*'>().id;
	const { user, followingCount, followerCount } = useRefreshUserDetailLayoutContext();
	if (!id || !user) {
		return <NotFound />;
	}
	return <SidebarLayout sidebar={<Card><InfoList items={[
		{ label: t('userInfo.uid'), value: id },
		{ label: t('userInfo.registeredAt'), value: <Time time={user.created_at} /> },
		{ label: t('userInfo.followingCount'), value: followingCount.toString() },
		{ label: t('userInfo.followerCount'), value: followerCount.toString() },
	]} /></Card>}></SidebarLayout>;
};