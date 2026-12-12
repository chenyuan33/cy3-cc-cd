import type { FC } from "hono/jsx";
import { User } from "../user";
import { renderToString } from "katex";
import 'katex/dist/katex.min.css';
import './md.css';
import type { JSX } from "hono/jsx/jsx-runtime";

type inlineNode =
	| { type: 'text'; text: string }
	| { type: 'em'; children: inlineNode[] }
	| { type: 'strong'; children: inlineNode[] }
	| { type: 'del'; children: inlineNode[] }
	| { type: 'katex'; maths: string }
	| { type: 'link'; href: string; children: inlineNode[] }
	| { type: 'image'; src: string; alt: string }
	| { type: 'code'; text: string }
	| { type: 'at'; uid: number };
type BlockNode =
	| { type: 'paragraph'; children: inlineNode[] }
	| { type: 'heading'; level: number; children: inlineNode[] }
	| { type: 'list'; start: number | null; items: BlockNode[][] }
	| { type: 'code'; text: string; lang: string | null }
	| { type: 'blockquote'; children: BlockNode[] }
	| { type: 'table'; head: inlineNode[][]; align: { left: boolean; right: boolean }[]; body: inlineNode[][][] }
	| { type: 'hr' };
const inlineRules: {
	test: (s: string, i: number) => boolean;
	parse: (s: string, i: number) => { node: inlineNode; length: number } | null;
}[] = [
		{
			test: (s, i) => i + 1 < s.length && /\\[\\`*_[\]()#+\-.!]/.test(s.slice(i, i + 2)),
			parse: (s, i) => ({ node: { type: 'text', text: s[i + 1]! }, length: 2 })
		},
		{
			test: (s, i) => s.startsWith('`', i),
			parse(s, i) {
				const end = s.indexOf('`', i + 1);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'code', text: s.slice(i + 1, end) }, length: end - i + 1 };
			}
		},
		{
			test: (s, i) => s.startsWith('$', i),
			parse(s, i) {
				const end = s.indexOf('$', i + 1);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'katex', maths: s.slice(i + 1, end) }, length: end - i + 1 };
			}
		},
		{
			test: (s, i) => s.startsWith('**', i),
			parse(s, i) {
				const end = s.indexOf('**', i + 2);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'strong', children: parseInline(s.slice(i + 2, end)) }, length: end - i + 2 };
			}
		},
		{
			test: (s, i) => s.startsWith('~~', i),
			parse(s, i) {
				const end = s.indexOf('~~', i + 2);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'del', children: parseInline(s.slice(i + 2, end)) }, length: end - i + 2 };
			}
		},
		{
			test: (s, i) => s.startsWith('*', i),
			parse(s, i) {
				const end = s.indexOf('*', i + 1);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'em', children: parseInline(s.slice(i + 1, end)) }, length: end - i + 1 };
			}
		},
		{
			test: (s, i) => s.startsWith('[', i),
			parse(s, i) {
				const close = s.indexOf('](', i + 1);
				if (close < 0) {
					return null;
				}
				const end = s.indexOf(')', close + 2);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'link', children: parseInline(s.slice(i + 1, close)), href: s.slice(close + 2, end) }, length: end - i + 1 };
			}
		},
		{
			test: (s, i) => s.startsWith('![', i),
			parse(s, i) {
				const close = s.indexOf('](', i + 2);
				if (close < 0) {
					return null;
				}
				const end = s.indexOf(')', close + 2);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'image', alt: s.slice(i + 2, close), src: s.slice(close + 2, end) }, length: end - i + 1 };
			}
		},
		{
			test: (s, i) => s.startsWith('@', i),
			parse(s, i) {
				let num = 0, _i = i, cur = s[++i];
				while (cur && cur >= '0' && cur <= '9') {
					num = num * 10 + parseInt(cur);
					cur = s[++i];
				}
				if (!Number.isFinite(num) || num <= 0) {
					return null;
				}
				return { node: { type: 'at', uid: num }, length: i - _i };
			}
		}
	];
const blockRules: {
	test: (s: string[], i: number) => boolean;
	parse: (s: string[], i: number) => { node: BlockNode; length: number } | null;
}[] = [
		{
			test: (s, i) => /^```/.test(s[i] ?? ''),
			parse(s, i) {
				const end = s.indexOf('```', i + 1);
				if (end < 0) {
					return null;
				}
				return { node: { type: 'code', text: s.slice(i + 1, end).join('\n'), lang: s[i]!.replace(/^```/, '').trim() }, length: end - i + 1 }
			}
		},
		{
			test: (s, i) => /^[\+\*\-]+$/.test(s[i] ?? ''),
			parse: () => ({ node: { type: 'hr' }, length: 1 })
		},
		{
			test: (s, i) => /^#{1,6} /.test(s[i] ?? ''),
			parse(s, i) {
				const match = /^(#{1,6}) (.*)$/.exec(s[i]!)!;
				return { node: { type: 'heading', level: match[1]!.length, children: parseInline(match[2]!) }, length: 1 };
			}
		},
		{
			test: (s, i) => /^([\+\*\-]|\d+\.) /.test(s[i] ?? ''),
			parse(s, i) {
				const _i = i, startString = s[i]!.split(' ')[0]!, items: BlockNode[][] = [];
				const start = /[\+\*\-]/.test(startString) ? null : parseInt(startString);
				let now = s[i], currentItem: string = '';
				while (now && now.trim()) {
					if (/^([\+\*\-]|\d+\.) /.test(now)) {
						if (currentItem) {
							items.push(parseBlock(currentItem));
							currentItem = '';
						}
						now = now.replace(/^([\+\*\-]|\d+\.) /, '');
					}
					currentItem += now.trimStart() + '\n';
					now = s[++i];
				}
				if (currentItem) {
					items.push(parseBlock(currentItem));
				}
				return { node: { type: 'list', start, items }, length: i - _i + 1 };
			}
		},
		{
			test: (s, i) => /^>/.test(s[i] ?? ''),
			parse(s, i) {
				const _i = i;
				let now = s[i], children: string = '';
				while (now && now.trim()) {
					children += now.replace(/^>?\s*/, '') + '\n';
					now = s[++i];
				}
				return { node: { type: 'blockquote', children: parseBlock(children) }, length: i - _i + 1 };
			}
		},
		{
			test: (s, i) => /^[=\-]+$/.test(s[i + 1] ?? ''),
			parse(s, i) {
				return { node: { type: 'heading', level: s[i + 1]![0] === '=' ? 1 : 2, children: parseInline(s[i]!) }, length: 2 };
			}
		},
		{
			test: (s, i) => !!s[i] && !!s[i + 1],
			parse(s, i) {
				const parseLine = (str: string) => str.replaceAll(/^\||\|$/g, '').split('|');
				const parseMdLine = (str: string) => parseLine(str).map(parseInline), _i = i;
				const head = parseMdLine(s[i]!), align = parseLine(s[i + 1]!).map(str => /^:?-+:?$/.test(str.trim()) ? {
					left: str.trim()[0] === ':',
					right: str.trim()[str.trim().length - 1] === ':'
				} : null), body: inlineNode[][][] = [];
				const noNull = (arr: ({ left: boolean; right: boolean } | null)[]): arr is { left: boolean; right: boolean }[] => {
					return !arr.includes(null);
				}
				if (head.length !== align.length || !noNull(align)) {
					return null;
				}
				i += 2;
				let now = s[i];
				while (now && now.trim()) {
					body.push(parseMdLine(now));
					now = s[++i];
				}
				return { node: { type: 'table', head, align, body }, length: i - _i + 1 };
			},
		}
	];
const parseInline = (s: string): inlineNode[] => {
	const nodes: inlineNode[] = [];
	let i = 0, buf = '';
	while (i < s.length) {
		let matched = false;
		for (const rule of inlineRules) {
			if (!rule.test(s, i)) {
				continue;
			}
			const result = rule.parse(s, i);
			if (!result) {
				continue;
			}
			if (buf) {
				nodes.push({ type: 'text', text: buf });
				buf = '';
			}
			nodes.push(result.node);
			i += result.length;
			matched = true;
			break;
		}
		if (!matched) {
			buf += s[i];
			i++;
		}
	}
	if (buf) {
		nodes.push({ type: 'text', text: buf });
	}
	return nodes;
};
const parseBlock = (s: string): BlockNode[] => {
	const lines = s.replaceAll(/\r\n?/g, '\n').split('\n');
	const nodes: BlockNode[] = [];
	let i = 0, buf = '';
	while (i < lines.length) {
		if (!lines[i]?.trim()) {
			if (buf) {
				nodes.push({ type: 'paragraph', children: parseInline(buf) });
				buf = '';
			}
			i++;
			continue;
		}
		let matched = false;
		for (const rule of blockRules) {
			if (!rule.test(lines, i)) {
				continue;
			}
			const result = rule.parse(lines, i);
			if (!result) {
				continue;
			}
			if (buf) {
				nodes.push({ type: 'paragraph', children: parseInline(buf) });
				buf = '';
			}
			nodes.push(result.node);
			i += result.length;
			matched = true;
			break;
		}
		if (!matched) {
			buf += lines[i] + '\n';
			i++;
		}
	}
	if (buf) {
		nodes.push({ type: 'paragraph', children: parseInline(buf) });
	}
	return nodes;
};
const renderInline = (node: inlineNode): JSX.Element => {
	switch (node.type) {
		case 'text':
			return <>{node.text}</>;
		case 'em':
			return <em>{node.children.map(renderInline)}</em>;
		case 'strong':
			return <strong>{node.children.map(renderInline)}</strong>;
		case 'del':
			return <del>{node.children.map(renderInline)}</del>;
		case 'katex':
			return <span dangerouslySetInnerHTML={{ __html: renderToString(node.maths, { throwOnError: false }) }} />;
		case 'link':
			try {
				return <a href={['https:', 'http:'].includes(new URL(node.href, location.href).protocol) ? node.href : '#'}>{node.children.map(renderInline)}</a>;
			} catch {
				return <>{node.children.map(renderInline)}</>;
			}
		case 'image':
			try {
				const srcurl = new URL(node.src, location.href), locurl = new URL(location.href);
				if (locurl.protocol === srcurl.protocol && locurl.host === srcurl.host) {
					return <img src={node.src} alt={node.alt} />;
				} else if (['https:', 'http:'].includes(srcurl.protocol)) {
					return <a href={node.src}>{node.alt || node.src}</a>;
				} else {
					return <>{node.alt || node.src}</>;
				}
			} catch {
				return <>{node.alt || node.src}</>;
			}
		case 'code':
			return <code>{node.text}</code>;
		case 'at':
			return <User user={node.uid} />;
		default:
			return <></>;
	}
}
const renderBlock = (node: BlockNode): JSX.Element => {
	switch (node.type) {
		case 'paragraph':
			return <p>{node.children.map(renderInline)}</p>;
		case 'heading':
			switch (node.level) {
				case 1:
					return <h1>{node.children.map(renderInline)}</h1>;
				case 2:
					return <h2>{node.children.map(renderInline)}</h2>;
				case 3:
					return <h3>{node.children.map(renderInline)}</h3>;
				case 4:
					return <h4>{node.children.map(renderInline)}</h4>;
				case 5:
					return <h5>{node.children.map(renderInline)}</h5>;
				case 6:
					return <h6>{node.children.map(renderInline)}</h6>;
				default:
					return <p>{node.children.map(renderInline)}</p>;
			}
		case 'list':
			const children = node.items.map((item, i) => <li key={i}>{item.map(renderBlock)}</li>);
			if (node.start === null) {
				return <ul>{children}</ul>;
			} else {
				return <ol start={node.start}>{children}</ol>;
			}
		case 'code':
			return <pre><code>{node.text}</code></pre>;
		case 'blockquote':
			return <blockquote>{node.children.map(renderBlock)}</blockquote>;
		case 'table':
			const getAlign = (i: number) => ({
				textAlign: node.align[i]?.left
					? node.align[i]?.right ? 'center' : 'left'
					: node.align[i]?.right ? 'right' : null
			});
			return <table>
				<thead><tr>{node.head.map((cell, i) => <th style={getAlign(i)}>{cell.map(renderInline)}</th>)}</tr></thead>
				<tbody>{node.body.map(row => <tr>{row.map((cell, i) => <td style={getAlign(i)}>{cell.map(renderInline)}</td>)}</tr>)}</tbody>
			</table>;
		case 'hr':
			return <hr />;
		default:
			return <></>;
	}
}
export const MdRender: FC<{ markdown: string }> = ({ markdown }) => <div data-markdown={markdown}>{parseBlock(markdown).map(renderBlock)}</div>;