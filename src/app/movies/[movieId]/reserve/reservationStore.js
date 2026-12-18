import { create } from 'zustand';

export const useReservationStore = create((set) => ({
  movieId: null,
  roomId: null,
  dateHour: null,
  price: null,
  selectedSeats: [],

  setReservationData: (data) => set(data),
  clearReservationData: () =>
    set({
      movieId: null,
      roomId: null,
      dateHour: null,
      price: null,
      selectedSeats: [],
    }),
}));

export default useReservationStore;
