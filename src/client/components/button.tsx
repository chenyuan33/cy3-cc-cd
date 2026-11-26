import type { FC } from "hono/jsx";
import { enableEmailVerify, permissionSpeak } from "../../settings";
import { t, tString } from "../i18n";
import { useCurrentUser, useCurrentUserEmail } from "../utils/currentUser";
import { createConfirm } from "./dialog";
import { navigate } from "@w3cj/ruta";
import { A } from "./a";
import type { JSX } from "hono/jsx/jsx-runtime";

const _SpeakButton: FC<{
	type: 'button' | 'submit',
	text: 'post' | 'reply',
	onClick?: ((event: MouseEvent) => void) | undefined,
	buttonless?: boolean
}> = ({ type, text, onClick = () => {}, buttonless }) => {
	const currentUser = useCurrentUser(), currentUserEmail = useCurrentUserEmail();
	let buttonContent = <></>;
	if (currentUser && !(currentUser!.permission & permissionSpeak)) {
		buttonContent = t('error.muted');
	} else if (!currentUser) {
		buttonContent = t(`${text}AfterLogin`, { link: <A href='/user/login'>{t('afterLoginLink')}</A> });
	} else if (currentUser && enableEmailVerify && !currentUserEmail) {
		buttonContent = t(`${text}AfterEmailVerify`, { link: <A href='/user/settings'>{t('afterEmailVerifyLink')}</A> });
	} else {
		buttonContent = t(text);
	}
	const disabled = !currentUser || enableEmailVerify && !currentUserEmail || !(currentUser!.permission & permissionSpeak);
	if (buttonless) {
		if (disabled) {
			return <span style={{ display: 'gray' }}>{buttonContent}</span>;
		} else {
			return <a href='javascript:void(0)' onClick={onClick}>{buttonContent}</a>;
		}
	} else {
		return <button type={type} onClick={onClick} disabled={disabled}>{buttonContent}</button>;
	}
};
const _SpeakButtonOrLink: FC<{
	text: 'post' | 'reply',
	onClick?: ((event: MouseEvent) => void) | undefined,
	href?: string | undefined,
	buttonless?: boolean
}> = ({ text, href, onClick, buttonless = false }) => href && useCurrentUser() && (!enableEmailVerify || useCurrentUserEmail()) && (useCurrentUser()!.permission & permissionSpeak)
	? <A href={href}><_SpeakButton type='button' text={text} onClick={onClick} buttonless={buttonless} /></A>
	: <_SpeakButton type='submit' text={text} onClick={onClick} buttonless={buttonless} />;
export const PostButton: FC<{ onClick?: ((event: MouseEvent) => void) | undefined, href?: string }> = ({ onClick, href }) => <_SpeakButtonOrLink onClick={onClick} href={href} text='post' />;
export const ReplyButton: FC<{ onClick?: ((event: MouseEvent) => void) | undefined, href?: string }> = ({ onClick, href }) => <_SpeakButtonOrLink onClick={onClick} href={href} text='reply' />;
export const PostLink: FC<{ onClick?: ((event: MouseEvent) => void) | undefined, href?: string }> = ({ onClick, href }) => <_SpeakButtonOrLink onClick={onClick} href={href} text='post' buttonless />;
export const ReplyLink: FC<{ onClick?: ((event: MouseEvent) => void) | undefined, href?: string }> = ({ onClick, href }) => <_SpeakButtonOrLink onClick={onClick} href={href} text='reply' buttonless />;
export const DeleteButton: FC<{ href: string, arg?: Record<string, string>, redirect: string, onSuccess?: () => void }> = ({ href, arg, redirect, onSuccess }) => <button class='dangerousButton' onClick={async () => {
	if (await createConfirm(tString('deleteConfirm'))) {
		const url = new URL(href, location.href);
		url.search = new URLSearchParams(arg).toString();
		await fetch(url.toString(), { method: 'DELETE', body: arg ? JSON.stringify(arg) : '', headers: { 'Content-Type': 'application/json' } });
		const redirectUrl = new URL(redirect, location.href);
		navigate(redirectUrl.pathname + redirectUrl.search);
		onSuccess?.();
	}
}}>{t('delete')}</button>;
export const FetchButton: FC<{ href: string, method?: 'get' | 'post' | 'put' | 'delete', arg?: Object, redirect?: string, text: string | JSX.Element, onSuccess?: () => void }> = ({ href, method = 'post', arg, redirect = '', text, onSuccess }) => <button onClick={() => fetch(href, { method: method.toUpperCase(), body: arg ? JSON.stringify(arg) : '', headers: { 'Content-Type': 'application/json' } }).then(() => { navigate(redirect); onSuccess?.(); })}>{text}</button>;
export const FetchLink: FC<{ href: string, method?: 'get' | 'post' | 'put' | 'delete', arg?: Object, redirect?: string, text: string | JSX.Element, onSuccess?: () => void }> = ({ href, method = 'post', arg, redirect = '', text, onSuccess }) => <a href='javascript:void(0)' onClick={() => fetch(href, { method: method.toUpperCase(), body: arg ? JSON.stringify(arg) : '', headers: { 'Content-Type': 'application/json' } }).then(() => { navigate(redirect); onSuccess?.(); })}>{text}</a>;
export const FetchJsonButton: FC<{ href: string, method?: 'get' | 'post' | 'put' | 'delete', arg?: Object, redirect?: string, text: string | JSX.Element, onSuccess?: (data: any) => void }> = ({ href, method = 'post', arg, redirect = '', text, onSuccess }) => <button onClick={() => fetch(href, { method: method.toUpperCase(), body: arg ? JSON.stringify(arg) : '', headers: { 'Content-Type': 'application/json' } }).then(x => x.json()).then(x => { navigate(redirect); onSuccess?.(x); })}>{text}</button>;
export const FetchJsonLink: FC<{ href: string, method?: 'get' | 'post' | 'put' | 'delete', arg?: Object, redirect?: string, text: string | JSX.Element, onSuccess?: (data: any) => void }> = ({ href, method = 'post', arg, redirect = '', text, onSuccess }) => <a href='javascript:void(0)' onClick={() => fetch(href, { method: method.toUpperCase(), body: arg ? JSON.stringify(arg) : '', headers: { 'Content-Type': 'application/json' } }).then(x => x.json()).then(x => { navigate(redirect); onSuccess?.(x); })}>{text}</a>;
export const DeleteLink: FC<{ href: string, arg?: Record<string, string>, redirect: string, onSuccess?: () => void }> = ({ href, arg, redirect, onSuccess }) => <a class='dangerousLink' href='javascript:void(0)' onClick={async () => {
	if (await createConfirm(tString('deleteConfirm'))) {
		const url = new URL(href, location.href);
		url.search = new URLSearchParams(arg).toString();
		fetch(url.toString(), { method: 'DELETE', body: arg ? JSON.stringify(arg) : '', headers: { 'Content-Type': 'application/json' } });
		const redirectUrl = new URL(redirect, location.href);
		navigate(redirectUrl.pathname + redirectUrl.search);
		onSuccess?.();
	}
}}>{t('delete')}</a>;