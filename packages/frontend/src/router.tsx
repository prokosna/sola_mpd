import { createBrowserRouter } from "react-router";

import {
	ROUTE_HOME,
	ROUTE_HOME_ALL_SONGS,
	ROUTE_HOME_BROWSER,
	ROUTE_HOME_FILE_EXPLORE,
	ROUTE_HOME_PLAY_QUEUE,
	ROUTE_HOME_PLAYLIST,
	ROUTE_HOME_PLUGIN,
	ROUTE_HOME_RADIO,
	ROUTE_HOME_RECENTLY_ADDED,
	ROUTE_HOME_SEARCH,
	ROUTE_HOME_SETTINGS,
	ROUTE_HOME_TEXT_TO_MUSIC_SEARCH,
	ROUTE_LANDING,
} from "./const/routes";
import { ErrorPage } from "./pages/ErrorPage";
import { AllSongsPage } from "./pages/home/AllSongsPage";
import { BrowserPage } from "./pages/home/BrowserPage";
import { FileExplorePage } from "./pages/home/FileExplorePage";
import { HomeErrorPage } from "./pages/home/HomeErrorPage";
import { HomeLayout } from "./pages/home/HomeLayout";
import { PlaylistPage } from "./pages/home/PlaylistPage";
import { PlayQueuePage } from "./pages/home/PlayQueuePage";
import { PluginsPage } from "./pages/home/PluginsPage";
import { RadioPage } from "./pages/home/RadioPage";
import { RecentlyAddedPage } from "./pages/home/RecentlyAddedPage";
import { SearchPage } from "./pages/home/SearchPage";
import { SettingsPage } from "./pages/home/SettingsPage";
import { TextToMusicSearchPage } from "./pages/home/TextToMusicSearchPage";
import { LandingPage } from "./pages/landing/LandingPage";
import { RootLayout } from "./pages/RootLayout";
import { RootPage } from "./pages/RootPage";

const router = createBrowserRouter([
	{
		path: "/",
		element: <RootLayout />,
		errorElement: <ErrorPage />,
		children: [
			{
				path: "/",
				element: <RootPage />,
			},
			{
				path: ROUTE_HOME,
				element: <HomeLayout />,
				errorElement: <HomeErrorPage />,
				children: [
					{
						path: ROUTE_HOME_PLAY_QUEUE.split("/").filter(Boolean).pop(),
						element: <PlayQueuePage />,
					},
					{
						path: ROUTE_HOME_BROWSER.split("/").filter(Boolean).pop(),
						element: <BrowserPage />,
					},
					{
						path: ROUTE_HOME_PLAYLIST.split("/").filter(Boolean).pop(),
						element: <PlaylistPage />,
					},
					{
						path: ROUTE_HOME_RADIO.split("/").filter(Boolean).pop(),
						element: <RadioPage />,
					},
					{
						path: ROUTE_HOME_RECENTLY_ADDED.split("/").filter(Boolean).pop(),
						element: <RecentlyAddedPage />,
					},
					{
						path: ROUTE_HOME_SEARCH.split("/").filter(Boolean).pop(),
						element: <SearchPage />,
					},
					{
						path: ROUTE_HOME_FILE_EXPLORE.split("/").filter(Boolean).pop(),
						element: <FileExplorePage />,
					},
					{
						path: ROUTE_HOME_PLUGIN.split("/").filter(Boolean).pop(),
						element: <PluginsPage />,
					},
					{
						path: `${ROUTE_HOME_SETTINGS.split("/").filter(Boolean).pop()}/:tab?`,
						element: <SettingsPage />,
					},
					{
						path: ROUTE_HOME_ALL_SONGS.split("/").filter(Boolean).pop(),
						element: <AllSongsPage />,
					},
					{
						path: ROUTE_HOME_TEXT_TO_MUSIC_SEARCH.split("/")
							.filter(Boolean)
							.pop(),
						element: <TextToMusicSearchPage />,
					},
				],
			},
			{
				path: ROUTE_LANDING,
				element: <LandingPage />,
			},
		],
	},
]);

export default router;
