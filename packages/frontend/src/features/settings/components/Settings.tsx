import { Box, Tabs } from "@mantine/core";
import { useNavigate, useParams } from "react-router";
import { ROUTE_HOME_SETTINGS } from "../../../const/routes";
import {
	resolveSettingsTabSlug,
	resolveSettingsTabValue,
} from "../functions/settingsTabSlug";
import { About } from "./About";
import { DeviceSettings } from "./DeviceSettings";
import { Profiles } from "./Profiles";
import { SettingsStates } from "./SettingsStates";
import { SharedSettings } from "./SharedSettings";

export function Settings() {
	const { tab } = useParams<{ tab?: string }>();
	const navigate = useNavigate();
	const activeTab = resolveSettingsTabValue(tab);

	function handleTabChange(value: string | null) {
		if (value === null) {
			return;
		}
		navigate(`${ROUTE_HOME_SETTINGS}/${resolveSettingsTabSlug(value)}`);
	}

	return (
		<Box w="100%" h="100%">
			<Tabs value={activeTab} onChange={handleTabChange}>
				<Tabs.List>
					<Tabs.Tab value="Profiles">Profiles</Tabs.Tab>
					<Tabs.Tab value="Shared">Shared</Tabs.Tab>
					<Tabs.Tab value="This Device">This Device</Tabs.Tab>
					<Tabs.Tab value="Raw Data">Raw Data</Tabs.Tab>
					<Tabs.Tab value="About">About</Tabs.Tab>
				</Tabs.List>
				<Tabs.Panel value="Profiles">
					<Box p={16}>
						<Profiles />
					</Box>
				</Tabs.Panel>
				<Tabs.Panel value="Shared">
					<Box p={16}>
						<SharedSettings />
					</Box>
				</Tabs.Panel>
				<Tabs.Panel value="This Device">
					<Box p={16}>
						<DeviceSettings />
					</Box>
				</Tabs.Panel>
				<Tabs.Panel value="Raw Data">
					<Box p={16}>
						<SettingsStates />
					</Box>
				</Tabs.Panel>
				<Tabs.Panel value="About">
					<Box p={16}>
						<About />
					</Box>
				</Tabs.Panel>
			</Tabs>
		</Box>
	);
}
