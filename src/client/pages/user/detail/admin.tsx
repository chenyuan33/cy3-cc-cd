import { useParams } from "@w3cj/ruta";
import { Card } from "../../../components/card";
import { t } from "../../../i18n";
import { AccessDenied, LoginRequired, NotFound } from "../../error";
import { useCurrentUser } from "../../../utils/currentUser";
import { permissionAdmin, permissionCount, type allPermissions } from "../../../../settings";
import { Form, FormCheckbox, FormInput } from "../../../components/form";
import { toast } from "../../../components/toast";
import { useRefreshUserDetailLayoutContext } from "./layout";

export const UserDetailAdmin = () => {
	const id = useParams<'/user/:id/*'>().id;
	const refreshUserDetailLayoutContext = useRefreshUserDetailLayoutContext();
	const data = refreshUserDetailLayoutContext.user, refresh = refreshUserDetailLayoutContext.refresh;
	const reload = () => {
		refresh();
	};
	const currentUser = useCurrentUser();
	if (!currentUser) {
		return <LoginRequired />;
	}
	if (!(currentUser.permission & permissionAdmin)) {
		return <AccessDenied />;
	}
	if (!id) {
		return <NotFound />;
	}
	if (!data) {
		return <NotFound />;
	}
	if ((data.permission & permissionAdmin) && currentUser.id !== 1) {
		return <AccessDenied />;
	}
	return <>
		<Card>
			<Form action='/api/admin/user/warn' method='post' onSuccess={() => {
				toast(t('operationSuccessful'), 'success');
				reload()
			}}>
				<input name='uid' type='hidden' value={data.id.toString()} />
				<FormInput name='comment' type='text' required />
				<button type='submit'>{t('warn')}</button>
			</Form>
		</Card>
		<Card>
			<Form action='/api/admin/user/name-violation' method='post' onSuccess={() => {
				toast(t('operationSuccessful'), 'success');
				reload()
			}}>
				<input type='hidden' name='uid' value={data.id.toString()} />
				<FormInput type='text' name='comment' required label={t('reason')} />
				<button type='submit'>{t('user.toggleUsernameViolation')}</button>
			</Form>
		</Card>
		<Card>
			<Form action='/api/admin/user/permission-set' method='post' onSuccess={() => {
				toast(t('operationSuccessful'), 'success');
				reload()
			}}>
				<input type='hidden' name='uid' value={data.id.toString()} />
				<FormInput type='text' name='comment' label={t('reason')} required />
				{Array.from({ length: permissionCount }, (_, i) => i).map(x => 1 << x).filter(x => x !== permissionAdmin || currentUser.id === 1).map(permissionId => <FormCheckbox id={'permission-' + permissionId} name={'p' + permissionId} label={t(`permission.${permissionId as allPermissions}`)} checked={!!(data.permission & permissionId)} />)}
				<button type='submit'>{t('save')}</button>
			</Form>
		</Card>
	</>;
};