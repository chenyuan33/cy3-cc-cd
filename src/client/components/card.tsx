import type { CSSProperties, FC, PropsWithChildren } from "hono/jsx";
import type { JSX } from "hono/jsx/jsx-runtime";

export const Card: FC<PropsWithChildren<Record<string, any>>> = ({ children, style, class: className, ...props }) => <div class={className + ' card'} style={{
	padding: '10px',
	margin: '10px 0',
	borderRadius: '10px',
	...style
}} {...props}>{children}</div>;
export const CardHeader: FC<{
	left: JSX.Element;
	right: JSX.Element;
	style?: CSSProperties;
	[k: string]: unknown;
}> = ({ left, right, style, ...props }) => <div style={{
	position: 'relative',
	top: '-10px',
	left: '-10px',
	width: '100%',
	borderRadius: '10px',
	display: 'flex',
	justifyContent: 'space-between',
	backgroundColor: 'light-dark(lightgray, #333333)',
	padding: '10px',
	...style
}} {...props}><div>{left}</div><div>{right}</div></div>;