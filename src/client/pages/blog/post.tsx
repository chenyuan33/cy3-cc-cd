import { navigate } from "@w3cj/ruta";
import { enableEmailVerify, permissionSpeak } from "../../../settings";
import { Card } from "../../components/card";
import { Form, FormInput, FormMdEditor, FormSelect } from "../../components/form";
import { useCurrentUser, useCurrentUserEmail } from "../../utils/currentUser";
import { t, tString } from "../../i18n";
import { setTitle } from "../../utils/setTitle";
import { EmailVerifyRequired, LoginRequired, Muted } from "../error";

export const BlogPost = () => {
	const currentUser = useCurrentUser();
	if (!currentUser) {
		return <LoginRequired />;
	}
	if (!(currentUser.permission & permissionSpeak)) {
		return <Muted />;
	}
	if (enableEmailVerify && !useCurrentUserEmail()) {
		return <EmailVerifyRequired />;
	}
	setTitle(tString('blog.post'));
	return <Card>
		<h1>{t('blog.post')}</h1>
		<Form action='/api/blog/post' method='post' onSuccess={data => navigate('/blog/' + data.id)}>
			<FormInput id='title' name='title' label={t('title')} required type='text' />
			<FormMdEditor id='content' name='content' label={t('content')} required />
			<button type='submit'>{t('blog.post')}</button>
		</Form>
	</Card>;
};