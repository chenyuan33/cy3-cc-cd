import { Hono } from "hono";
import type { AppEnv, userInfo } from "../../types";
import { accessDenied, contentRequired, emailVerifyRequired, loginRequired, missingParams, muted, notFound, titleRequired } from "../errorPages";
import { enableEmailVerify, permissionSpeak } from "../../settings";
import { processAt } from "../../at";
import { userInfoDatas } from "./user";

export type blogBasicInfo = {
	id: number,
	user: userInfo,
	title: string,
	created_at: string
};
export type blogInfo = blogBasicInfo & { content: string };
export type blogReplyInfo = {
	id: number,
	parent?: blogReplyInfo | { [key in keyof blogReplyInfo]: null },
	user: userInfo,
	content: string,
	created_at: string
};
const app = new Hono<AppEnv>();
app.get('/list', async c => {
	const { page: page_, perpage } = c.get('reqBody');
	const page = Math.max(parseInt(page_ || '1') || 1, 1);
	const perPage = Math.max(1, Math.min(parseInt(perpage || '20') || 20, 20));
	return c.json({
		blog: ((await c.env.db.prepare(`
			SELECT
				b.id, b.title, b.created_at,
				json_object (
					${userInfoDatas.map(schema => `'${schema}', u.${schema}`)}
				) AS user
			FROM blog b
			JOIN users u ON b.uid = u.id
			ORDER BY b.created_at DESC
			LIMIT ?
			OFFSET ?
		`).bind(perPage, perPage * (page - 1)).all<{ user: string, [attr: string]: unknown }>()).results).map(({ user, ...attr }) => ({ user: JSON.parse(user), ...attr })),
		total: (await c.env.db.prepare(`SELECT COUNT(*) as total FROM blog`).first<{ total: number }>())?.total
	});
});
app.get('/detail/:id{\\d+}', async c => {
	const id = parseInt(c.req.param('id')), { page: page_, perpage } = c.get('reqBody');
	const page = Math.max(parseInt(page_ || '1') || 1, 1);
	const perPage = Math.max(1, Math.min(parseInt(perpage || '20') || 20, 20));
	const info = await c.env.db.prepare(`
		SELECT
			b.id, b.title, b.content, b.created_at,
			json_object (
				${userInfoDatas.map(key => `'${key}', u.${key}`)}
			) AS user
		FROM blog b
		JOIN users u ON b.uid = u.id
		WHERE b.id = ?`).bind(id).first<{ id: number, category: string, title: string, content: string, created_at: string, pin: number, user: string }>();
	if (!info) {
		return c.json({ exists: false });
	}
	return c.json({
		exists: true,
		info: { ...info, user: JSON.parse(info.user) },
		replyCount: (await c.env.db.prepare('SELECT COUNT(*) as total FROM blog_reply WHERE blog_id = ?').bind(id).first<{ total: number }>())?.total,
		replies: (await c.env.db.prepare(`
			SELECT
				b.id, b.content, b.created_at,
				CASE
					WHEN b.parent_id = 0 THEN json_object (
						'id', 0,
						'content', di.content,
						'created_at', di.created_at,
						'user', json_object (
							${userInfoDatas.map(key => `'${key}', u.${key}`)}
						)
					)
					WHEN b.parent_id IS NULL THEN NULL
					WHEN p.id IS NULL THEN json_object (
						'id', NULL,
						'content', NULL,
						'created_at', NULL,
						'user', NULL
					)
					ELSE json_object (
						'id', p.id,
						'content', p.content,
						'created_at', p.created_at,
						'user', json_object (
							${userInfoDatas.map(key => `'${key}', pu.${key}`)}
						)
					)
				END AS parent,
				json_object (
					${userInfoDatas.map(key => `'${key}', u.${key}`)}
				) AS user
			FROM blog_reply b
			JOIN blog di ON b.blog_id = di.id
			JOIN users u ON b.uid = u.id
			LEFT JOIN blog_reply p ON b.parent_id = p.id
			LEFT JOIN users pu ON p.uid = pu.id
			WHERE b.blog_id = ?
			ORDER BY b.created_at
			LIMIT ?
			OFFSET ?
		`).bind(id, perPage, (page - 1) * perPage).all<{ id: number, content: string, created_at: string, user: string, parent: string }>()).results.map(({ user, parent, ...attr }) => ({
			user: JSON.parse(user),
			parent: parent === null ? null : JSON.parse(parent),
			...attr
		}))
	});
});
app.post('/post', async c => {
    const currentUser = c.get('currentUser'), { title, content } = c.get('reqBody');
    if (!currentUser) {
        return loginRequired(c);
    }
    if (enableEmailVerify && !c.get('currentUserEmail')) {
        return emailVerifyRequired(c);
    }
    if (!(currentUser.permission & permissionSpeak)) {
        return muted(c);
    }
    if (!title) {
        return titleRequired(c);
    }
    if (!content) {
        return contentRequired(c);
    }
    const id = (await c.env.db.prepare('INSERT INTO blog (uid, title, content) VALUES (?, ?, ?) RETURNING id')
        .bind(currentUser.id, title, content).first<{ id: number }>())?.id;
    await processAt(c, content, '/blog/' + id);
    return c.json({ success: true, id });
});
app.delete('/delete', async c => {
    const currentUser = c.get('currentUser'), { blog_id } = c.get('reqBody');
    if (!currentUser) {
        return loginRequired(c);
    }
    if (!blog_id) {
        return notFound(c);
    }
    const blog = await c.env.db.prepare('SELECT uid FROM blog WHERE id = ?').bind(blog_id).first<{ uid: number }>();
    if (!blog) {
        return notFound(c);
    }
    if (currentUser.id !== 1 && currentUser.id !== blog.uid) {
        return accessDenied(c);
    }
    await c.env.db.prepare('DELETE FROM blog_reply WHERE blog_id = ?').bind(blog_id).run();
    await c.env.db.prepare('DELETE FROM blog WHERE id = ?').bind(blog_id).run();
    return c.json({ success: true });
});
app.post('/edit', async c => {
    const currentUser = c.get('currentUser'), { blog_id, title, content } = c.get('reqBody');
    if (!currentUser) {
        return loginRequired(c);
    }
    if (!blog_id || !title || !content) {
        return contentRequired(c);
    }
    const blog = await c.env.db.prepare('SELECT uid FROM blog WHERE id = ?').bind(blog_id).first<{ uid: number }>();
    if (!blog) {
        return notFound(c);
    }
    if (currentUser.id !== 1 && currentUser.id !== blog.uid) {
        return accessDenied(c);
    }
    await c.env.db.prepare('UPDATE blog SET title = ?, content = ? WHERE id = ?').bind(title, content, blog_id).run();
    return c.json({ success: true });
});
app.post('/reply', async c => {
    const currentUser = c.get('currentUser'), { blog_id, parent_id: parent_id_got, content } = c.get('reqBody');
    if (!currentUser) {
        return loginRequired(c);
    }
    if (enableEmailVerify && !c.get('currentUserEmail')) {
        return emailVerifyRequired(c);
    }
    if (!(currentUser.permission & permissionSpeak)) {
        return muted(c);
    }
    if (!blog_id) {
        return notFound(c);
    }
    if (!content) {
        return contentRequired(c);
    }
    const blog = await c.env.db.prepare('SELECT id, uid FROM blog WHERE id = ?').bind(blog_id).first<{ id: number, uid: number }>();
    if (!blog) {
        return notFound(c);
    }
    const parent_id_ = parseInt(parent_id_got ?? '');
    const parent_id = Number.isNaN(parent_id_) ? null : parent_id_;
    const id = (await c.env.db.prepare('INSERT INTO blog_reply (blog_id, parent_id, uid, content) VALUES (?, ?, ?, ?) RETURNING id').bind(blog_id, parent_id, currentUser.id, content).first<{ id: number }>())?.id;
    await processAt(c, content, '/blog/reply/' + id);
    if (parent_id !== null) {
        const parent_uid = (parent_id
            ? await c.env.db.prepare('SELECT uid FROM blog_reply WHERE id = ?').bind(parent_id).first<{ uid: number }>()
            : await c.env.db.prepare('SELECT uid FROM blog WHERE id = ?').bind(blog_id).first<{ uid: number }>())?.uid;
        if (parent_uid !== currentUser.id) {
            await c.env.db.prepare('INSERT INTO notification (uid, type, payload) VALUES (?, \'blog-reply-replied\', ?)').bind(parent_uid, JSON.stringify({ blog_id, uid: currentUser.id, parent_id, id })).run();
        }
    }
    return c.json({ success: true });
});
app.post('/reply/edit', async c => {
    const currentUser = c.get('currentUser'), { reply_id, content } = c.get('reqBody');
    if (!currentUser) {
        return loginRequired(c);
    }
    if (!reply_id || !content) {
        return contentRequired(c);
    }
    const reply = await c.env.db.prepare('SELECT uid FROM blog_reply WHERE id = ?').bind(reply_id).first<{ uid: number }>();
    if (!reply) {
        return notFound(c);
    }
    if (currentUser.id !== 1 && currentUser.id !== reply.uid) {
        return accessDenied(c);
    }
    await c.env.db.prepare('UPDATE blog_reply SET content = ? WHERE id = ?').bind(content, reply_id).run();
    return c.json({ success: true });
});
app.delete('/reply/delete', async c => {
    const currentUser = c.get('currentUser'), { reply_id } = c.get('reqBody');
    if (!currentUser) {
        return loginRequired(c);
    }
    if (!reply_id) {
        return notFound(c);
    }
    const reply = await c.env.db.prepare('SELECT uid FROM blog_reply WHERE id = ?').bind(reply_id).first<{ uid: number }>();
    if (!reply) {
        return notFound(c);
    }
    if (currentUser.id !== 1 && currentUser.id !== reply.uid) {
        return accessDenied(c);
    }
    await c.env.db.prepare('DELETE FROM blog_reply WHERE id = ?').bind(reply_id).run();
    return c.json({ success: true });
});
app.get('/reply/redirect', async c => {
    const { id } = c.get('reqBody');
    if (!id) {
        return missingParams(c);
    }
    const reply = await c.env.db.prepare('SELECT uid FROM blog_reply WHERE id = ?').bind(id).first<{ uid: number }>();
    if (!reply) {
        return c.json({ blog_id: null });
    }
	const blog_id = (await c.env.db.prepare('SELECT blog_id FROM blog_reply WHERE id = ?').bind(id).first<{ blog_id: number }>())?.blog_id;
    return c.json({ blog_id, page: Math.floor(((await c.env.db.prepare('SELECT COUNT(*) as total FROM blog_reply WHERE blog_id = ? AND id < ?').bind(blog_id, id).first<{ total: number }>())?.total ?? 0) / 20) + 1 });
});
export default app;