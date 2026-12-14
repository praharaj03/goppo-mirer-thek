import { expect, it } from "vitest";
import { readBytes, readJson } from "../src/lib/request";
import { resourceSchema } from "../src/lib/validation";
import { artwork, imageOrigin, isUpload } from "../src/lib/images";
import { normalizeStory } from "../src/lib/editorial";
import { newReleases } from "../src/lib/releases";
import type { Catalog } from "../src/lib/types";

function input(body: string, type = "application/json") {
  return new Request("https://gmt.example/api/test", {
    method: "PUT", headers: { "content-type": type }, body,
  });
}

it("limits streamed bytes even without a content-length header", async () => {
  await expect(readBytes(input("abcd"), 3)).rejects.toMatchObject({status:413});
  await expect(readJson(input("{}", "text/plain"))).rejects.toMatchObject({status:415});
  await expect(readJson(input("{"))).rejects.toMatchObject({status:400});
  await expect(readJson(input('{"name":"GMT"}'))).resolves.toEqual({name:"GMT"});
});

it.each(["$set", "name.first", "__proto__", "constructor", "prototype"])("rejects reserved document key %s", async key => {
  await expect(readJson(input(JSON.stringify({ nested: [{[key]:1}] })))).rejects.toMatchObject({status:400});
});

it("allows only GMT uploads and validated source links on resources", () => {
  const record = {slug:"news",name:"News",published:true,source:"https://www.youtube.com/@realmir"};
  const url = imageOrigin + "/uploads/" + crypto.randomUUID() + ".webp";
  expect(resourceSchema.safeParse({...record,image:url}).success).toBe(true);
  expect(isUpload(url + "?next=example.org")).toBe(false);
  expect(resourceSchema.safeParse({...record,image:"https://example.org/photo.png"}).success).toBe(false);
  expect(resourceSchema.safeParse({...record,source:"javascript:void(0)"}).success).toBe(false);
  expect(resourceSchema.safeParse({...record,data:{}}).success).toBe(false);
  expect(() => artwork("/images/../file.png")).toThrow();
});

it("derives thumbnails from the ID even for an older stored record", () => {
  const story = normalizeStory("abcdefghijk","Example",{thumbnail:"/images/thumbnails/abcdefghijk.jpg"});
  expect(story.thumbnail).toBe("https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg");
});

it("orders uploads, premieres, new live sessions and published community news without old or future items", () => {
  const date = (day: number) => new Date(Date.UTC(2026, 11, day)).toISOString();
  const catalog: Catalog = {
    stories: [
      normalizeStory("abcdefghijk","Older", {publishedAt:date(1)}),
      normalizeStory("abcdefghijl","Short", {publishedAt:date(4),isShort:true}),
      normalizeStory("abcdefghijm","Live", {publishedAt:date(1),broadcast:"live",startedAt:date(5)}),
      normalizeStory("abcdefghijn","Later", {publishedAt:date(15)}),
      normalizeStory("abcdefghijo","Premiere", {publishedAt:date(6),broadcast:"upcoming"}),
    ],
    resources:{
      posts:[{name:"News",slug:"news",source:"https://youtube.com",createdAt:date(1),publishedAt:date(7)}],
      announcements:[{name:"Notice",slug:"notice",source:"https://youtube.com",createdAt:date(3)}],
    },
    playlists: [], channel: {title:"GMT",description:"",subscribers:null,views:null,videos:null,
      fetchedAt:date(10),source:"youtube-api"}, lastSync:null, source:"youtube-api"
  };
  expect(newReleases(catalog,null)).toEqual([]);
  const latest = newReleases(catalog,date(2),Date.parse(date(10)));
  expect(latest.map(item=>item.title)).toEqual(["News","Premiere","Live","Short","Notice"]);
  expect(latest[0].href).toBe("/posts#news");
  expect(newReleases(catalog,date(7),Date.parse(date(10)))).toEqual([]);
});
