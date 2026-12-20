import type { GetRowIdParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { useAtomValue } from "jotai";
import { useCallback, useMemo, useRef } from "react";

import { useAgGridNearBottomTrigger } from "../../../lib/agGrid/hooks/useAgGridNearBottomTrigger";
import { useAgGridTheme } from "../../../lib/agGrid/hooks/useAgGridTheme";
import { ContextMenu, type ContextMenuSection } from "../../context_menu";
import { globalFilterTokensAtom } from "../../global_filter/states/atoms/globalFilterAtom";
import { CenterSpinnerOverlay } from "../../loading/components/CenterSpinnerOverlay";
import { useAgGridReactData } from "../hooks/useAgGridReactData";
import { useHandleRowDataUpdated } from "../hooks/useHandleRowDataUpdated";
import { useHandleSelectionChange } from "../hooks/useHandleSelectionChange";
import { useOpenContextMenu } from "../hooks/useOpenContextMenu";
import { useSyncSelectedValues } from "../hooks/useSyncSelectedValues";
import type {
	SelectListContextMenuItemParams,
	SelectListRowValue,
} from "../types/selectListTypes";

const DEFAULT_NEAR_BOTTOM_THRESHOLD = 5;
const NO_ROWS_FILTERED_MESSAGE = "No items match the filter.";

export type SelectListProps = {
	id: string;
	values: SelectListRowValue[];
	selectedValues: SelectListRowValue[];
	headerTitle?: string;
	contextMenuSections: ContextMenuSection<SelectListContextMenuItemParams>[];
	isLoading: boolean;
	isGlobalFilterEnabled: boolean;
	noRowsMessage: string;
	allowMultipleSelection: boolean;
	onItemsSelected: (selectedValues: SelectListRowValue[]) => Promise<void>;
	onLoadingCompleted: () => Promise<void>;
	// Fires when the user has scrolled within `nearBottomThreshold` rows of the
	// last row, or wheels/swipes toward the end of a list too short to scroll.
	// Callers may use this to trigger progressive loading.
	onScrolledNearBottom?: () => void;
	nearBottomThreshold?: number;
};

export function SelectList(props: SelectListProps) {
	const ref = useRef<HTMLDivElement>(null);
	const gridRef = useRef<AgGridReact>(null);

	const { rowData, columnDefs } = useAgGridReactData(
		props.values,
		props.headerTitle,
	);

	const openContextMenu = useOpenContextMenu(props.id);

	const getRowId = useCallback((params: GetRowIdParams) => {
		return String(params.data.key);
	}, []);

	const handleSelectionChange = useHandleSelectionChange(props.onItemsSelected);
	const syncSelectedValues = useSyncSelectedValues(
		gridRef,
		props.selectedValues,
	);
	const handleRowDataUpdated = useHandleRowDataUpdated(
		props.onLoadingCompleted,
		syncSelectedValues,
	);

	const handleBodyScroll = useAgGridNearBottomTrigger(
		ref,
		gridRef,
		props.onScrolledNearBottom,
		props.nearBottomThreshold ?? DEFAULT_NEAR_BOTTOM_THRESHOLD,
	);

	const globalFilterTokens = useAtomValue(globalFilterTokensAtom);
	const noRowsText =
		props.isGlobalFilterEnabled && globalFilterTokens.length > 0
			? NO_ROWS_FILTERED_MESSAGE
			: props.noRowsMessage;
	const overlayComponentParams = useMemo(
		() => ({ noRows: { overlayText: noRowsText } }),
		[noRowsText],
	);

	const theme = useAgGridTheme();

	return (
		<>
			<CenterSpinnerOverlay visible={props.isLoading}>
				<div ref={ref} style={{ height: "100%", width: "100%" }}>
					<AgGridReact
						{...(props.headerTitle === undefined && {
							headerHeight: 0,
						})}
						{...(props.headerTitle === undefined && {
							containerStyle: {
								"--ag-wrapper-border": "none", // Remove border to avoid duplication with layout border
							},
						})}
						ref={gridRef}
						theme={theme}
						rowData={rowData}
						columnDefs={columnDefs}
						onCellContextMenu={openContextMenu}
						onSelectionChanged={handleSelectionChange}
						onRowDataUpdated={handleRowDataUpdated}
						onBodyScroll={handleBodyScroll}
						animateRows={false}
						overlayComponentParams={overlayComponentParams}
						rowSelection={{
							mode: props.allowMultipleSelection ? "multiRow" : "singleRow",
							checkboxes: false,
							headerCheckbox: false,
							enableSelectionWithoutKeys: props.allowMultipleSelection,
							enableClickSelection: true,
						}}
						rowDragManaged={false}
						rowDragMultiRow={false}
						suppressCellFocus={true}
						preventDefaultOnContextMenu={true}
						getRowId={getRowId}
					/>
				</div>
			</CenterSpinnerOverlay>
			<ContextMenu id={props.id} sections={props.contextMenuSections} />
		</>
	);
}
