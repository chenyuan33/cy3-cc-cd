import type { FC } from "hono/jsx";

export const MdRender: FC<{ markdown: string }> = ({ markdown }) => {
	return <span data-markdown={markdown}>{markdown}</span>;
};