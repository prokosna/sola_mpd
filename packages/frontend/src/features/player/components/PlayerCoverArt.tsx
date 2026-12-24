import { Box, Center, Image } from "@mantine/core";
import { IconMusic, IconRadio } from "@tabler/icons-react";
import { useCoverArtDisplay } from "../hooks/useCoverArtDisplay";
import { usePlayerCoverArt } from "../hooks/usePlayerCoverArt";

export function PlayerCoverArt({ size }: { size: number }) {
	const { url, isStream } = usePlayerCoverArt();
	const { visibleUrl, pendingUrl, onLoad, onError } = useCoverArtDisplay(url);
	const PlaceholderIcon = isStream ? IconRadio : IconMusic;

	return (
		<Box
			w={size}
			h={size}
			pos="relative"
			style={{ flexShrink: 0 }}
			data-testid="player-cover-art"
		>
			{visibleUrl === undefined ? (
				<Center
					w="100%"
					h="100%"
					bg="var(--mantine-color-default-hover)"
					c="dimmed"
					bdrs="sm"
					data-testid="player-cover-art-placeholder"
				>
					<PlaceholderIcon size={size / 2} aria-hidden />
				</Center>
			) : null}
			{/* Keyed by URL so the pending element is kept once it becomes visible. */}
			{[visibleUrl, pendingUrl].map((src) =>
				src === undefined ? null : (
					<Image
						key={src}
						src={src}
						alt={src === visibleUrl ? "Cover art" : ""}
						pos="absolute"
						top={0}
						left={0}
						w={size}
						h={size}
						fit="contain"
						radius="sm"
						opacity={src === visibleUrl ? 1 : 0}
						onLoad={() => onLoad(src)}
						onError={() => onError(src)}
					/>
				),
			)}
		</Box>
	);
}
