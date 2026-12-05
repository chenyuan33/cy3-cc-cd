import { type FC, type PropsWithChildren } from "hono/jsx";
import { FetchJsonButton, FetchJsonLink } from "./button";
import { t } from "../i18n";
import { toast } from "./toast";

const ThemeApply: FC<PropsWithChildren<{ themeId: number, FetchComponent: typeof FetchJsonLink & typeof FetchJsonButton }>> = ({ themeId, children = t('apply'), FetchComponent }) => {
	return <FetchComponent href={'/api/theme/apply/' + themeId} redirect='' onSuccess={(data: { success: false, message: string } | { success: true }) => {
		if (data.success) {
			toast(t('appliedSuccessful'), 'success');
			location.reload();
		} else {
			toast(t('theme.notFound'), 'error');
		}
	}}>{children}</FetchComponent>;
};
export const ThemeApplyLink: FC<PropsWithChildren<{ themeId: number }>> = props => <ThemeApply {...props} FetchComponent={FetchJsonLink} />;
export const ThemeApplyButton: FC<PropsWithChildren<{ themeId: number }>> = props => <ThemeApply {...props} FetchComponent={FetchJsonButton} />;