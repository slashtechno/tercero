// Icon name → Lucide component. The names live in packages/shared/src/registries/icons.ts. `Record<IconName, …>` makes
// the compiler fail here when a name has no icon. Browse icons at https://lucide.dev/icons.

import Accessibility from '@lucide/svelte/icons/accessibility';
import ArrowLeft from '@lucide/svelte/icons/arrow-left';
import Bike from '@lucide/svelte/icons/bike';
import BookOpen from '@lucide/svelte/icons/book-open';
import Bookmark from '@lucide/svelte/icons/bookmark';
import Building2 from '@lucide/svelte/icons/building-2';
import Camera from '@lucide/svelte/icons/camera';
import Check from '@lucide/svelte/icons/check';
import ChevronDown from '@lucide/svelte/icons/chevron-down';
import ChevronLeft from '@lucide/svelte/icons/chevron-left';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import CircleCheck from '@lucide/svelte/icons/circle-check';
import Clock from '@lucide/svelte/icons/clock';
import Coffee from '@lucide/svelte/icons/coffee';
import Coins from '@lucide/svelte/icons/coins';
import Dice5 from '@lucide/svelte/icons/dice-5';
import Download from '@lucide/svelte/icons/download';
import Drama from '@lucide/svelte/icons/drama';
import ExternalLink from '@lucide/svelte/icons/external-link';
import Flag from '@lucide/svelte/icons/flag';
import Funnel from '@lucide/svelte/icons/funnel';
import GitMerge from '@lucide/svelte/icons/git-merge';
import Heart from '@lucide/svelte/icons/heart';
import History from '@lucide/svelte/icons/history';
import IceCreamCone from '@lucide/svelte/icons/ice-cream-cone';
import Landmark from '@lucide/svelte/icons/landmark';
import Laptop from '@lucide/svelte/icons/laptop';
import List from '@lucide/svelte/icons/list';
import LoaderCircle from '@lucide/svelte/icons/loader-circle';
import Locate from '@lucide/svelte/icons/locate';
import MapIcon from '@lucide/svelte/icons/map';
import MapPin from '@lucide/svelte/icons/map-pin';
import Mountain from '@lucide/svelte/icons/mountain';
import Navigation from '@lucide/svelte/icons/navigation';
import Palette from '@lucide/svelte/icons/palette';
import Pencil from '@lucide/svelte/icons/pencil';
import Plug from '@lucide/svelte/icons/plug';
import Plus from '@lucide/svelte/icons/plus';
import Settings from '@lucide/svelte/icons/settings';
import Share from '@lucide/svelte/icons/share';
import Share2 from '@lucide/svelte/icons/share-2';
import Shield from '@lucide/svelte/icons/shield';
import SquarePlus from '@lucide/svelte/icons/square-plus';
import Sun from '@lucide/svelte/icons/sun';
import Toilet from '@lucide/svelte/icons/toilet';
import TreePine from '@lucide/svelte/icons/tree-pine';
import User from '@lucide/svelte/icons/user';
import Users from '@lucide/svelte/icons/users';
import Utensils from '@lucide/svelte/icons/utensils';
import Volleyball from '@lucide/svelte/icons/volleyball';
import Wifi from '@lucide/svelte/icons/wifi';
import WifiOff from '@lucide/svelte/icons/wifi-off';
import Wine from '@lucide/svelte/icons/wine';
import Wrench from '@lucide/svelte/icons/wrench';
import X from '@lucide/svelte/icons/x';
import type { IconName } from '@tercero/shared';
import type { Component } from 'svelte';

export const icons: Record<IconName, Component<{ class?: string }>> = {
	filter: Funnel,
	mountain: Mountain,
	bike: Bike,
	wifi: Wifi,
	restroom: Toilet,
	plug: Plug,
	coins: Coins,
	sun: Sun,
	accessible: Accessibility,
	clock: Clock,
	pin: MapPin,
	heart: Heart,
	map: MapIcon,
	list: List,
	pencil: Pencil,
	plus: Plus,
	user: User,
	shield: Shield,
	camera: Camera,
	check: Check,
	x: X,
	share: Share2,
	'share-ios': Share, // what an iPhone shows
	'square-plus': SquarePlus,
	directions: Navigation,
	locate: Locate,
	flag: Flag,
	'check-circle': CircleCheck,
	merge: GitMerge,
	download: Download,
	history: History,
	'wifi-off': WifiOff,
	external: ExternalLink,
	'chevron-down': ChevronDown,
	'chevron-left': ChevronLeft,
	'chevron-right': ChevronRight,
	settings: Settings,
	coffee: Coffee,
	book: BookOpen,
	tree: TreePine,
	users: Users,
	laptop: Laptop,
	wrench: Wrench,
	dice: Dice5,
	bookmark: Bookmark,
	landmark: Landmark,
	ball: Volleyball,
	building: Building2,
	glass: Wine,
	utensils: Utensils,
	'ice-cream': IceCreamCone,
	palette: Palette,
	drama: Drama,
	'arrow-left': ArrowLeft,
	spinner: LoaderCircle,
};
