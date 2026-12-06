import Ionicons from '@react-native-vector-icons/ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Movie } from '@/src/movies';
import { fonts } from '@/src/theme';

const INK = '#ffffff';

const SEARCH_TERMS: Record<string, string> = {
	m1: 'Inception 2010',
	m2: 'Interstellar 2014',
	m3: 'The Dark Knight 2008',
	m4: 'Pulp Fiction 1994',
	m5: 'Forrest Gump 1994',
	m6: 'The Matrix 1999',
	m7: 'The Shawshank Redemption',
	m8: 'The Godfather 1972',
	m9: 'Titanic 1997',
	m10: 'Avatar 2009',
	m11: 'Gladiator 2000',
	m12: 'The Lord of the Rings The Fellowship of the Ring',
	m13: "Harry Potter and the Sorcerer's Stone",
	m14: 'Shrek 2001',
	m15: 'The Lion King 1994',
	m16: 'Toy Story 1995',
	m17: 'Frozen 2013',
	m18: 'Jurassic Park 1993',
	m19: 'Jaws 1975',
	m20: 'Back to the Future 1985',
	m21: 'Star Wars Episode IV A New Hope',
	m22: 'Avengers Endgame',
	m23: 'Joker 2019',
	m24: 'Parasite 2019',
	m25: 'La La Land 2016',
	m26: 'Whiplash 2014',
	m27: 'The Silence of the Lambs',
	m28: 'Se7en 1995',
	m29: 'Fight Club 1999',
	m30: 'Pirates of the Caribbean The Curse of the Black Pearl',
	m31: 'Home Alone 1990',
	m32: 'The Pianist 2002',
	m33: "Schindler's List",
	m34: 'Mad Max Fury Road',
	m35: 'Dune 2021',
	m36: 'Oppenheimer 2023',
	m37: 'Barbie 2023',
	m38: 'Top Gun Maverick',
	m39: 'Coco 2017',
	m40: 'The Intouchables 2011',
};

const posterCache: Record<string, string> = {};
const inFlight: Record<string, Promise<string | undefined> | undefined> = {};

async function fetchPoster(movie: Movie): Promise<string | undefined> {
	if (posterCache[movie.id]) return posterCache[movie.id];
	const existing = inFlight[movie.id];
	if (existing) return existing;

	const term = (SEARCH_TERMS[movie.id] || movie.title).toLowerCase();
	const url = `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(term)}.json`;

	inFlight[movie.id] = fetch(url)
		.then((res) => (res.ok ? res.json() : null))
		.then((data) => {
			const hit = (data?.d ?? []).find((item: any) => item?.i?.imageUrl);
			const rawUrl: string | undefined = hit?.i?.imageUrl;
			if (rawUrl) {
				// Zmniejszamy rozdzielczość do 600px szerokości, żeby plakaty ładowały się błyskawicznie
				const optimized = rawUrl.replace('._V1_.', '._V1_UX600_.');
				posterCache[movie.id] = optimized;
				return optimized;
			}
			return undefined;
		})
		.catch(() => undefined)
		.finally(() => {
			delete inFlight[movie.id];
		});

	return inFlight[movie.id];
}

export function Poster({
	movie,
	size = 'md',
	style,
}: {
	movie: Movie;
	size?: 'sm' | 'md' | 'lg';
	style?: ViewStyle;
}) {
	const icon = size === 'lg' ? 140 : size === 'md' ? 64 : 26;
	const [posterUrl, setPosterUrl] = useState<string | undefined>(
		() => posterCache[movie.id],
	);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		setFailed(false);
		if (posterCache[movie.id]) {
			setPosterUrl(posterCache[movie.id]);
			return;
		}
		let active = true;
		fetchPoster(movie).then((uri) => {
			if (active && uri) setPosterUrl(uri);
		});
		return () => {
			active = false;
		};
	}, [movie.id]);

	return (
		<LinearGradient
			colors={movie.colors}
			start={{ x: 0, y: 0 }}
			end={{ x: 1, y: 1 }}
			style={[styles.root, style]}
		>
			<View style={styles.iconWrap}>
				<Ionicons
					name={movie.icon as any}
					size={icon}
					color={INK}
					style={styles.icon}
				/>
			</View>
			{size === 'md' && (
				<Text numberOfLines={2} style={[styles.title, styles.titleMd]}>
					{movie.title.toUpperCase()}
				</Text>
			)}
			{posterUrl && !failed && (
				<Image
					source={{ uri: posterUrl }}
					style={StyleSheet.absoluteFill}
					resizeMode='cover'
					onError={() => setFailed(true)}
				/>
			)}
		</LinearGradient>
	);
}

const styles = StyleSheet.create({
	root: { overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
	iconWrap: { alignItems: 'center', justifyContent: 'center' },
	icon: { opacity: 0.85 },
	title: {
		color: INK,
		fontFamily: fonts.display,
		textAlign: 'center',
		paddingHorizontal: 8,
		marginTop: 8,
	},
	titleMd: { fontSize: 20, lineHeight: 22 },
});
