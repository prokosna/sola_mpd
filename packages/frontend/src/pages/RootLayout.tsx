import {
	CellStyleModule,
	ClientSideRowModelApiModule,
	ColumnApiModule,
	enableDevValidations,
	ModuleRegistry,
	RowApiModule,
	RowDragModule,
	RowSelectionModule,
	RowStyleModule,
	ScrollApiModule,
	TooltipModule,
} from "ag-grid-community";
import { Suspense } from "react";
import { ErrorNotifier } from "../features/error_notification";
import { StoreLayout } from "./StoreLayout";
import "react-contexify/dist/ReactContexify.css";
import "../global.css";

if (import.meta.env.DEV) {
	enableDevValidations();
}

ModuleRegistry.registerModules([
	RowDragModule,
	TooltipModule,
	RowSelectionModule,
	CellStyleModule,
	ClientSideRowModelApiModule,
	ColumnApiModule,
	RowApiModule,
	RowStyleModule,
	ScrollApiModule,
]);

export function RootLayout() {
	return (
		<>
			<ErrorNotifier />
			{/* The store suspends below, so that the notifier listens before any atom is read. */}
			<Suspense>
				<StoreLayout />
			</Suspense>
		</>
	);
}
