import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const musicService = {
  async getLibrary() {
    await simulateNetworkDelay(300, 450);
    return useAppStore.getState().songs;
  },

  async searchSongs(query = '', genre = 'All') {
    await simulateNetworkDelay(300, 450);
    const songs = useAppStore.getState().songs;
    const normalized = query.trim().toLowerCase();

    return songs.filter((track) => {
      const matchesGenre = genre === 'All' || track.genre.toLowerCase() === genre.toLowerCase();
      if (!matchesGenre) return false;
      if (!normalized) return true;
      return (
        track.title.toLowerCase().includes(normalized) ||
        track.artist.toLowerCase().includes(normalized) ||
        (track.album && track.album.toLowerCase().includes(normalized)) ||
        track.genre.toLowerCase().includes(normalized)
      );
    });
  },

  async toggleSaveSong(songId) {
    await simulateNetworkDelay(150, 240);
    return useAppStore.getState().toggleSaveMusic(songId);
  },
};
