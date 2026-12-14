import { expect, it } from "vitest";
import { emptyLibrary, useMember, useLibrary } from "../src/lib/store";
it("keeps likes, notes, playlists and progress behind sign-in", () => {
  useMember.setState({ signedIn: false, configured: true });
  const library = useLibrary.getState();
  const save = () => {
    library.toggle("favorites", "story");
    library.patch({ notes: { story: "Note" } });
    library.playlist({
      id: "playlist",
      name: "Listen",
      storyIds: ["story"],
      description: "",
      visibility: "private",
      updatedAt: "2026-12-14",
    });
    library.progress({ id: "story", position: 50, duration: 300, completed: false, updatedAt: "2026-12-14" });
  };
  library.patch({ consent: true });
  save();
  expect(useMember.getState().prompt).toBe(true);
  expect(useLibrary.getState().data).toEqual({ ...emptyLibrary, consent: true });
  useMember.setState({ signedIn: true, prompt: false });
  save();
  expect(useLibrary.getState().data).toMatchObject({
    favorites: ["story"],
    notes: { story: "Note" },
    playlists: [{ id: "playlist" }],
    history: [{ position: 50 }],
  });
  library.removePlaylist("playlist");
  library.toggle("favorites", "story");
  expect(useLibrary.getState().data).toMatchObject({ favorites: [], playlists: [] });
  library.clear();
  useMember.setState({ signedIn: false, configured: false });
});
