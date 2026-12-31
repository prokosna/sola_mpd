import {
	ActionIcon,
	useComputedColorScheme,
	useMantineColorScheme,
} from "@mantine/core";
import { IconMoon, IconSun } from "@tabler/icons-react";

export function ColorModeSwitchButton() {
	const { setColorScheme } = useMantineColorScheme();
	const scheme = useComputedColorScheme();

	return (
		<ActionIcon
			size="md"
			variant="transparent"
			aria-label={
				scheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
			}
			onClick={() => {
				setColorScheme(scheme === "dark" ? "light" : "dark");
			}}
		>
			{scheme === "dark" ? <IconSun /> : <IconMoon />}
		</ActionIcon>
	);
}
