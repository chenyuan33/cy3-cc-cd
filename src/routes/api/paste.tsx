import { Hono } from "hono";
import type { AppEnv, userInfo } from "../../types";
import { accessDenied, contentRequired, emailVerifyRequired, loginRequired, muted, notFound } from "../errorPages";
import { enableEmailVerify, permissionSpeak } from "../../settings";
import { processAt } from "../../at";
import { userInfoDatas } from "./user";

export type pasteBasicInfo = {
	id: number,
	user: userInfo,
	content: string,
	created_at: string
};
export type pasteInfo = pasteBasicInfo & { content: string };
const app = new Hono<AppEnv>();
app.get('/', async c => {
	const { page: page_, perpage } = c.get('reqBody'), currentUser = c.get('currentUser');
	if (!currentUser) {
		return loginRequired(c);
	}
	const page = Math.max(parseInt(page_ || '1') || 1, 1);
	const perPage = Math.max(1, Math.min(parseInt(perpage || '20') || 20, 20));
	return c.json({
		paste: ((await c.env.db.prepare(`
			SELECT
				p.id, p.content, p.created_at,
				json_object (
					${userInfoDatas.map(schema => `'${schema}', u.${schema}`)}
				) AS user
			FROM paste p
			JOIN users u ON p.uid = u.id
			WHERE p.uid = ?
			ORDER BY p.created_at DESC
			LIMIT ?
			OFFSET ?
		`).bind(currentUser.id, perPage, perPage * (page - 1)).all<{ user: string, [attr: string]: unknown }>()).results).map(({ user, ...attr }) => ({ user: JSON.parse(user), ...attr })),
		total: (await c.env.db.prepare(`SELECT COUNT(*) as total FROM paste WHERE uid = ?`).bind(currentUser.id).first<{ total: number }>())?.total
	});
});
app.get('/:id{\\d+}', async c => {
	const id = parseInt(c.req.param('id'));
	const info = await c.env.db.prepare(`
		SELECT
			p.id, p.content, p.created_at,
			json_object (
				${userInfoDatas.map(key => `'${key}', u.${key}`)}
			) AS user
		FROM paste p
		JOIN users u ON p.uid = u.id
		WHERE p.id = ?`).bind(id).first<{ id: number, content: string, created_at: string, user: string }>();
	if (!info) {
		return c.json({ exists: false });
	}
	return c.json({ exists: true, info: { ...info, user: JSON.parse(info.user) } });
});
app.post('/', async c => {
	const currentUser = c.get('currentUser'), { content } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (enableEmailVerify && !c.get('currentUserEmail')) {
		return emailVerifyRequired(c);
	}
	if (!(currentUser.permission & permissionSpeak)) {
		return muted(c);
	}
	if (!content) {
		return contentRequired(c);
	}
	const id = (await c.env.db.prepare('INSERT INTO paste (uid, content) VALUES (?, ?) RETURNING id')
		.bind(currentUser.id, content).first<{ id: number }>())?.id;
	await processAt(c, content, '/paste/' + id);
	return c.json({ success: true, id });
});
app.delete('/:id', async c => {
	const currentUser = c.get('currentUser'), id = c.req.param('id');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!id) {
		return notFound(c);
	}
	const paste = await c.env.db.prepare('SELECT uid FROM paste WHERE id = ?').bind(id).first<{ uid: number }>();
	if (!paste) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== paste.uid) {
		return accessDenied(c);
	}
	await c.env.db.prepare('DELETE FROM paste WHERE id = ?').bind(id).run();
	return c.json({ success: true });
});
app.put('/:id', async c => {
	const currentUser = c.get('currentUser'), id = c.req.param('id'), { content } = c.get('reqBody');
	if (!currentUser) {
		return loginRequired(c);
	}
	if (!id || !content) {
		return contentRequired(c);
	}
	const paste = await c.env.db.prepare('SELECT uid FROM paste WHERE id = ?').bind(id).first<{ uid: number }>();
	if (!paste) {
		return notFound(c);
	}
	if (currentUser.id !== 1 && currentUser.id !== paste.uid) {
		return accessDenied(c);
	}
	await c.env.db.prepare('UPDATE paste SET content = ? WHERE id = ?').bind(content, id).run();
	return c.json({ success: true });
});
export default app;