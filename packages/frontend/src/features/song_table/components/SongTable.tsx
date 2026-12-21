import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { GetRowIdParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { useAtomValue } from "jotai";
import { type JSX, type RefObject, useCallback, useMemo, useRef } from "react";

import { useAgGridNearBottomTrigger } from "../../../lib/agGrid/hooks/useAgGridNearBottomTrigger";
import { useAgGridTheme } from "../../../lib/agGrid/hooks/useAgGridTheme";
import { ContextMenu, type ContextMenuSection } from "../../context_menu";
import { globalFilterTokensAtom } from "../../global_filter/states/atoms/globalFilterAtom";
import { CenterSpinnerOverlay } from "../../loading/components/CenterSpinnerOverlay";
import { useIsCompactMode, useIsTouchDevice } from "../../user_device";
import { getSongTableCountText } from "../functions/songTableCount";
import { getSongTableNoRowsMessage } from "../functions/songTableNoRows";
import { useAgGridReactData } from "../hooks/useAgGridReactData";
import { useHandleColumnsUpdated } from "../hooks/useHandleColumnsUpdated";
import { useHandleFirstDataRendered } from "../hooks/useHandleFirstDataRendered";
import { useHandleRowClick } from "../hooks/useHandleRowClick";
import { useHandleRowDataUpdated } from "../hooks/useHandleRowDataUpdated";
import { useHandleRowDoubleClick } from "../hooks/useHandleRowDoubleClick";
import { useHandleRowDragEnded } from "../hooks/useHandleRowDragEnded";
import { useHandleSelectionChange } from "../hooks/useHandleSelectionChange";
import { useKeyboardShortcutCopy } from "../hooks/useKeyboardShortcutCopy";
import { useKeyboardShortcutSelectAll } from "../hooks/useKeyboardShortcutSelectAll";
import { useOpenContextMenu } from "../hooks/useOpenContextMenu";
import { usePreventClickTextSelection } from "../hooks/usePreventClickTextSelection";
import { useRowClassRules } from "../hooks/useRowClassRules";
import { useSongsMap } from "../hooks/useSongsMap";
import { useSyncColumnSortState } from "../hooks/useSyncColumnSortState";
import type {
	SongTableColumnView,
	SongTableContextMenuItemParams,
	SongTableKeyType,
	SongTableNoRows,
	SongTableRowData,
} from "../types/songTableTypes";
import { SongTableCountOverlay } from "./SongTableCountOverlay";

const NEAR_BOTTOM_THRESHOLD = 5;

export type SongTableProps = {
	id: string;
	songTableKeyType: SongTableKeyType;
	songs: Song[];
	columns: SongTableColumnView[];
	isSortingEnabled: boolean;
	isReorderingEnabled: boolean;
	isGlobalFilterEnabled: boolean;
	unfilteredSongCount: number | undefined;
	contextMenuSections: ContextMenuSection<SongTableContextMenuItemParams>[];
	isLoading: boolean;
	noRows: SongTableNoRows;
	contextMenuAnchorRef?: RefObject<HTMLElement | null>;
	scrollToPlayingSong?: boolean;
	onSongsReordered: (orderedSongs: Song[]) => Promise<void>;
	onColumnsUpdated: (updatedColumns: SongTableColumnView[]) => Promise<void>;
	onSongsSelected: (selectedSongs: Song[]) => Promise<void>;
	onSongDoubleClick: (clickedSong: Song, songs: Song[]) => Promise<void>;
	onLoadingCompleted: () => Promise<void>;
	onScrolledNearBottom?: () => void;
};

export function SongTable(props: SongTableProps): JSX.Element {
	const isCompact = useIsCompactMode();
	const isTouchDevice = useIsTouchDevice();

	const ref = useRef<HTMLDivElement>(null);
	const gridRef = useRef<AgGridReact>(null);

	const songsMap = useSongsMap(props.songs, props.songTableKeyType);

	const openContextMenu = useOpenContextMenu(
		props.id,
		props.songTableKeyType,
		songsMap,
		props.columns,
		props.isSortingEnabled,
		props.contextMenuAnchorRef,
	);

	useKeyboardShortcutSelectAll(ref, gridRef, songsMap, props.onSongsSelected);
	useKeyboardShortcutCopy(ref, gridRef, songsMap, props.columns);
	usePreventClickTextSelection(ref);

	const { rowData, columnDefs, selectionColumnDef } = useAgGridReactData(
		props.songs,
		props.songTableKeyType,
		props.columns,
		props.isSortingEnabled,
		props.isReorderingEnabled,
		isCompact,
	);

	useSyncColumnSortState(
		gridRef,
		props.columns,
		!isCompact && props.isSortingEnabled,
	);

	const rowClassRules = useRowClassRules(props.songTableKeyType, songsMap);

	const getRowId = useCallback((params: GetRowIdParams<SongTableRowData>) => {
		return String(params.data.key);
	}, []);

	const handleRowClick = useHandleRowClick();
	const handleColumnsUpdated = useHandleColumnsUpdated(
		props.columns,
		props.isSortingEnabled,
		props.onColumnsUpdated,
	);
	const handleRowDragEnded = useHandleRowDragEnded(
		songsMap,
		props.onSongsReordered,
	);
	const handleSelectionChange = useHandleSelectionChange(
		songsMap,
		props.onSongsSelected,
	);
	const handleRowDoubleClick = useHandleRowDoubleClick(
		songsMap,
		props.onSongDoubleClick,
	);
	const handleRowDataUpdated = useHandleRowDataUpdated(
		props.onLoadingCompleted,
	);
	const handleFirstDataRendered = useHandleFirstDataRendered(
		props.songTableKeyType,
		props.scrollToPlayingSong ?? false,
	);

	const handleBodyScroll = useAgGridNearBottomTrigger(
		ref,
		gridRef,
		props.onScrolledNearBottom,
		NEAR_BOTTOM_THRESHOLD,
	);

	const globalFilterTokens = useAtomValue(globalFilterTokensAtom);
	const isGlobalFilterApplied =
		props.isGlobalFilterEnabled && globalFilterTokens.length > 0;
	const countText = props.isLoading
		? undefined
		: getSongTableCountText(
				props.songs.length,
				props.unfilteredSongCount,
				isGlobalFilterApplied,
			);
	const { isIdle, message } = props.noRows;
	const overlayComponentParams = useMemo(
		() => ({
			noRows: {
				overlayText: getSongTableNoRowsMessage(
					{ isIdle, message },
					isGlobalFilterApplied,
				),
			},
		}),
		[isIdle, message, isGlobalFilterApplied],
	);

	const theme = useAgGridTheme();

	return (
		<>
			<CenterSpinnerOverlay visible={props.isLoading}>
				<div ref={ref} style={{ height: "100%", width: "100%" }}>
					<AgGridReact
						ref={gridRef}
						theme={theme}
						rowData={rowData}
						columnDefs={columnDefs}
						onSortChanged={!isCompact ? handleColumnsUpdated : undefined}
						onColumnMoved={!isCompact ? handleColumnsUpdated : undefined}
						onRowDragEnd={handleRowDragEnded}
						onRowDoubleClicked={handleRowDoubleClick}
						onColumnResized={!isCompact ? handleColumnsUpdated : undefined}
						onCellContextMenu={openContextMenu}
						onSelectionChanged={handleSelectionChange}
						onRowDataUpdated={handleRowDataUpdated}
						onRowClicked={handleRowClick}
						onBodyScroll={handleBodyScroll}
						animateRows={true}
						overlayComponentParams={overlayComponentParams}
						enableCellTextSelection={true}
						ensureDomOrder={true}
						colResizeDefault={"shift"}
						rowSelection={{
							mode: "multiRow",
							checkboxes: isTouchDevice,
							headerCheckbox: isTouchDevice,
							enableClickSelection: true,
							enableSelectionWithoutKeys: false,
						}}
						rowDragManaged={true}
						rowDragMultiRow={true}
						preventDefaultOnContextMenu={true}
						rowClassRules={rowClassRules}
						getRowId={getRowId}
						rowHeight={isCompact ? 60 : 30}
						alwaysMultiSort={!!isTouchDevice}
						selectionColumnDef={selectionColumnDef}
						onFirstDataRendered={handleFirstDataRendered}
					/>
				</div>
				<SongTableCountOverlay text={countText} />
			</CenterSpinnerOverlay>
			<ContextMenu id={props.id} sections={props.contextMenuSections} />
		</>
	);
}
