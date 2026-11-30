import { MantineProvider } from "@mantine/core";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TreeNode } from "../types/treeViewTypes";
import { FileExploreDirectoryNavLink } from "./FileExploreDirectoryNavLink";

describe("FileExploreDirectoryNavLink", () => {
	it("selects a parent folder that also has subfolders while expanding its children", () => {
		const onClick = vi.fn(async () => {});
		const tree: TreeNode = {
			id: "Album",
			label: "Album",
			isSelected: false,
			onClick,
			children: [
				{
					id: "Album/Scans",
					label: "Scans",
					isSelected: false,
					onClick,
					children: [],
				},
			],
		};

		render(
			<MantineProvider>
				<FileExploreDirectoryNavLink node={tree} />
			</MantineProvider>,
		);

		const parent = screen.getByText("Album").closest("a");
		expect(parent?.getAttribute("aria-expanded")).toBe("false");

		fireEvent.click(screen.getByText("Album"));
		expect(onClick).toHaveBeenCalledTimes(1);
		expect(onClick).toHaveBeenCalledWith("Album");
		expect(parent?.getAttribute("aria-expanded")).toBe("true");

		fireEvent.click(screen.getByText("Scans"));
		expect(onClick).toHaveBeenCalledTimes(2);
		expect(onClick).toHaveBeenLastCalledWith("Album/Scans");
	});
});
