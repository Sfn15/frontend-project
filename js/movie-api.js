import {CONFIG} from './config.js';


//fetch helper for APIs

async function fetchData(url){
    try {
        const response = await fetch(url);
        if(!response.ok){
            throw new Error(`HTTP error: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Fetch error:', error)
        throw error;
    }
}


function tmdbUrl(endpoint, params ={}){
    const url = new URL(`${CONFIG.TMDB_BASE_URL}${endpoint}`);
    url.searchParams.set('api_key', CONFIG.TMDB_API_KEY);
    Object.entries(params).forEach(([key, value]) => {
        if (value) url.searchParams.set(key, value);
    });
    return url.toString();
}


export async function getTrending(page = 1) {
    return fetchData(tmdbUrl('/trending/movie/week', { page }));
}

export async function getPopular(page = 1) {
    return fetchData(tmdbUrl('/movie/popular', { page }));
}

export async function searchMovies(query, page = 1, filters = {}) {
    return fetchData(tmdbUrl('/search/movie', {
        query,
        page,
        year: filters.year,
        with_genres: filters.genre,
        sort_by: filters.sort,
    }));
}

export async function getMovieDetails(movieId) {
    return fetchData(tmdbUrl(`/movie/${movieId}`));
}

export async function getMovieCredits(movieId) {
    return fetchData(tmdbUrl(`/movie/${movieId}/credits`));
}

export async function getMovieVideos(movieId) {
    return fetchData(tmdbUrl(`/movie/${movieId}/videos`));
}

export async function getSimilarMovies(movieId, page = 1) {
    return fetchData(tmdbUrl(`/movie/${movieId}/similar`, { page }));
}

export async function discoverMovies(filters = {}, page = 1) {
    return fetchData(tmdbUrl('/discover/movie', {
        page,
        with_genres: filters.genre,
        primary_release_year: filters.year,
        sort_by: filters.sort || 'popularity.desc',
    }));
}


//get all movie details at once

export async function getFullMovieDetails(movieId) {
    const [details, credits, videos, similar] = await Promise.all([
        getMovieDetails(movieId),
        getMovieCredits(movieId),
        getMovieVideos(movieId),
        getSimilarMovies(movieId),
    ]);

    return { details, credits, videos, similar };
}



export async function getWeather(city = 'Beirut') {
    const url = `${CONFIG.OPENWEATHER_BASE_URL}/weather?q=${city}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=metric`;
    return fetchData(url);
}

export async function getWeatherByCoords(lat, lon) {
    const url = `${CONFIG.OPENWEATHER_BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${CONFIG.OPENWEATHER_API_KEY}&units=metric`;
    return fetchData(url);
}



// Mock reviews since TMDb reviews require additional auth

export async function getMockReviews(movieId) {
// JSONPlaceholder only has 100 posts so we use modulo to always get a valid id
    const postId = (movieId % 100) || 1;
    const [post, comments] = await Promise.all([
        fetchData(`${CONFIG.PLACEHOLDER_BASE_URL}/posts/${postId}`),
        fetchData(`${CONFIG.PLACEHOLDER_BASE_URL}/posts/${postId}/comments`),
    ]);
    return { post, comments };
}


// image helpers
export function getPosterUrl(path) {
    if (!path) return '/assets/images/no-poster.png';
    return `${CONFIG.TMDB_IMAGE_BASE}${path}`;
}

export function getBackdropUrl(path) {
    if (!path) return '';
    return `${CONFIG.TMDB_BACKDROP_BASE}${path}`;
}
