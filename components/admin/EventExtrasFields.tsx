"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Music2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { EventLineupArtist } from "@/components/events/detail/EventLineup";

interface EventExtrasFieldsProps {
  lineup: EventLineupArtist[];
  onLineupChange: (lineup: EventLineupArtist[]) => void;
  settingTagsText: string;
  onSettingTagsTextChange: (value: string) => void;
  amenitiesText: string;
  onAmenitiesTextChange: (value: string) => void;
  restrictionsText: string;
  onRestrictionsTextChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * Admin form fields for an event's lineup (billing order) and "Good to know"
 * lists (`setting_tags`, `amenities`, `restrictions`).
 */
export function EventExtrasFields({
  lineup,
  onLineupChange,
  settingTagsText,
  onSettingTagsTextChange,
  amenitiesText,
  onAmenitiesTextChange,
  restrictionsText,
  onRestrictionsTextChange,
  disabled = false,
}: EventExtrasFieldsProps) {
  const addArtist = () => {
    onLineupChange([...lineup, { name: "", tag: null, photo_url: null }]);
  };

  const updateArtist = (
    index: number,
    patch: Partial<EventLineupArtist>,
  ) => {
    onLineupChange(
      lineup.map((artist, i) => (i === index ? { ...artist, ...patch } : artist)),
    );
  };

  const removeArtist = (index: number) => {
    onLineupChange(lineup.filter((_, i) => i !== index));
  };

  const moveArtist = (index: number, delta: -1 | 1) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= lineup.length) return;
    const copy = [...lineup];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, item);
    onLineupChange(copy);
  };

  return (
    <div className="space-y-8">
      {/* Lineup Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Music2 className="h-4 w-4 text-primary" />
            <div>
              <h3 className="text-lg font-medium">Lineup</h3>
              <p className="text-xs text-muted-foreground">
                Performers in billing order (headliner first). Leave empty to hide the section.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addArtist}
            disabled={disabled}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add artist
          </Button>
        </div>

        {lineup.length > 0 && (
          <div className="space-y-3">
            {lineup.map((artist, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/20 p-3 md:grid-cols-[1fr_1fr_1.2fr_auto] md:items-end"
              >
                <div className="space-y-1">
                  <Label htmlFor={`lineup-name-${index}`} className="text-xs">
                    Name
                  </Label>
                  <Input
                    id={`lineup-name-${index}`}
                    value={artist.name}
                    onChange={(e) =>
                      updateArtist(index, { name: e.target.value })
                    }
                    placeholder="e.g. Strings"
                    disabled={disabled}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`lineup-tag-${index}`} className="text-xs">
                    Tag (optional)
                  </Label>
                  <Input
                    id={`lineup-tag-${index}`}
                    value={artist.tag ?? ""}
                    onChange={(e) =>
                      updateArtist(index, { tag: e.target.value || null })
                    }
                    placeholder="e.g. Headliner"
                    disabled={disabled}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`lineup-photo-${index}`} className="text-xs">
                    Photo URL (optional)
                  </Label>
                  <Input
                    id={`lineup-photo-${index}`}
                    value={artist.photo_url ?? ""}
                    onChange={(e) =>
                      updateArtist(index, { photo_url: e.target.value || null })
                    }
                    placeholder="https://..."
                    disabled={disabled}
                    className="h-9"
                  />
                </div>
                <div className="flex items-center gap-1 justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => moveArtist(index, -1)}
                    disabled={disabled || index === 0}
                    aria-label="Move artist up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => moveArtist(index, 1)}
                    disabled={disabled || index === lineup.length - 1}
                    aria-label="Move artist down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive hover:text-destructive"
                    onClick={() => removeArtist(index)}
                    disabled={disabled}
                    aria-label="Remove artist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Good to know Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <div>
            <h3 className="text-lg font-medium">Good to know</h3>
            <p className="text-xs text-muted-foreground">
              Separate items with commas or new lines. Leave blank to hide a tile.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="setting_tags" className="text-sm font-medium">
              Setting
            </Label>
            <Textarea
              id="setting_tags"
              value={settingTagsText}
              onChange={(e) => onSettingTagsTextChange(e.target.value)}
              placeholder={"Outdoors, Standing"}
              rows={3}
              disabled={disabled}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amenities" className="text-sm font-medium">
              Amenities
            </Label>
            <Textarea
              id="amenities"
              value={amenitiesText}
              onChange={(e) => onAmenitiesTextChange(e.target.value)}
              placeholder={"Parking, Valet, Food & drinks inside"}
              rows={3}
              disabled={disabled}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="restrictions" className="text-sm font-medium">
              Not allowed
            </Label>
            <Textarea
              id="restrictions"
              value={restrictionsText}
              onChange={(e) => onRestrictionsTextChange(e.target.value)}
              placeholder={"No smoking, No pets, No under-5s"}
              rows={3}
              disabled={disabled}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
