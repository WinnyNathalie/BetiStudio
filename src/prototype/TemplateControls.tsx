import { useRef } from "react";
import {
  BUILTIN_PRODUCT_TEMPLATES,
  fieldsOf,
  isDetail,
  type ProductTemplate,
  type TextLayer,
} from "../productTemplates";
import { validateTemplates } from "../workspaceResources";
import type { BrandColor } from "../brandKits";

type Update = (patch: Partial<ProductTemplate>) => void;
export function TemplateControls({
  t,
  update,
  add,
  remove,
  save,
  notice,
  palette,
}: {
  t: ProductTemplate;
  update: Update;
  add: (t: ProductTemplate) => void;
  remove: () => void;
  save: () => void;
  notice: (msg: string) => void;
  palette: BrandColor[];
}) {
  const file = useRef<HTMLInputElement>(null);
  const fields = fieldsOf(t);
  const builtin = BUILTIN_PRODUCT_TEMPLATES.some((b) => b.id === t.id);
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(t)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.download = "template.json";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <>
      <div className="org-toolbar">
        <button
          className="org-chip"
          onClick={() =>
            add({
              ...structuredClone(BUILTIN_PRODUCT_TEMPLATES[0]),
              name: "New template",
            })
          }
        >
          New template
        </button>
        <button className="org-chip" onClick={save}>
          Save template
        </button>
        <button
          className="org-chip"
          onClick={() => {
            const name = prompt("Template name", t.name)?.trim();
            if (name) update({ name: name.slice(0, 100) });
          }}
        >
          Rename
        </button>
        <button
          className="org-chip"
          disabled={builtin}
          onClick={() => {
            if (confirm("Delete " + t.name + "?")) remove();
          }}
        >
          Delete template
        </button>
        <button className="org-chip" onClick={download}>
          Export JSON
        </button>
        <button className="org-chip" onClick={() => file.current?.click()}>
          Import JSON
        </button>
        <input
          hidden
          aria-label="Import template file"
          type="file"
          accept=".json"
          ref={file}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 1048576) throw Error();
              const parsed = JSON.parse(await f.text());
              validateTemplates([parsed]);
              add(parsed);
            } catch {
              notice("Invalid template. Choose a valid JSON file up to 1 MiB.");
            }
          }}
        />
      </div>
      <details className="backup-option">
        <summary>Canvas and placement</summary>
        <div className="org-toolbar">
          {[
            [1200, 1200],
            [1600, 2000],
            [2400, 2400],
          ].map(([width, height]) => (
            <button
              key={width}
              className="org-chip"
              onClick={() => update({ width, height })}
            >
              {width} × {height}
            </button>
          ))}
        </div>
        {(
          [
            "width",
            "height",
            "marginPct",
            "safeAreaPct",
            "borderWidthPx",
            "offsetXPct",
            "offsetYPct",
            "productScalePct",
          ] as const
        ).map((k, i) => (
          <label key={k}>
            {
              [
                "Width",
                "Height",
                "Margin %",
                "Safe area %",
                "Border px",
                "X offset %",
                "Y offset %",
                "Scale %",
              ][i]
            }
            <input
              key={t[k]}
              type="number"
              min={[1, 1, 0, 0, 0, -50, -50, 20][i]}
              max={[16384, 16384, 40, 40, 1024, 50, 50, 100][i]}
              step={i < 2 ? 1 : 0.1}
              defaultValue={t[k]}
              onBlur={(e) => {
                const v = e.target.valueAsNumber;
                if (
                  !Number.isFinite(v) ||
                  !e.target.validity.valid ||
                  (k === "width" && v * t.height > 80000000) ||
                  (k === "height" && v * t.width > 80000000)
                ) {
                  e.target.value = String(t[k]);
                  notice("Invalid size or value. Maximum 80 MP.");
                  return;
                }
                update({ [k]: v });
              }}
            />
          </label>
        ))}
        <label>
          Border color
          <input
            type="color"
            value={t.borderColor}
            onChange={(e) => update({ borderColor: e.target.value })}
          />
        </label>
        <div className="org-toolbar">
          {palette.map((c) => (
            <button
              key={c.id}
              className="org-chip"
              onClick={() => update({ borderColor: c.hex })}
            >
              Border · {c.name}
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={!!t.rounded}
            onChange={(e) => update({ rounded: e.target.checked })}
          />{" "}
          Rounded border
        </label>
      </details>
      <div className="org-toolbar">
        <button className="org-chip" onClick={() => update({ offsetXPct: 0 })}>
          Center X
        </button>
        <button className="org-chip" onClick={() => update({ offsetYPct: 0 })}>
          Center Y
        </button>
        <button
          className="org-chip"
          onClick={() =>
            update({ offsetXPct: 0, offsetYPct: 0, productScalePct: 100 })
          }
        >
          Reset placement
        </button>
      </div>
      <p>Drag the photo within its margins. Placement stops at the edges.</p>
      {isDetail(t) ? (
        <p>Clean detail · No text, logos, dates or watermarks.</p>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={t.includeBrandWatermark}
              onChange={(e) =>
                update({ includeBrandWatermark: e.target.checked })
              }
            />{" "}
            Include Brand Kit watermark
          </label>
          <details className="backup-option">
            <summary>Product fields</summary>
            {(["brand", "product", "dimensions"] as const).map((k, i) => (
              <label key={k}>
                {["Brand name", "Product name", "Dimensions"][i]}
                <input
                  maxLength={256}
                  value={fields[k]}
                  onChange={(e) => {
                    const text = "{" + k + "}";
                    const layers = t.textLayers.some((l) =>
                      l.text.includes(text),
                    )
                      ? t.textLayers
                      : [
                          ...t.textLayers,
                          {
                            ...BUILTIN_PRODUCT_TEMPLATES[0].textLayers[0],
                            id: crypto.randomUUID(),
                            text,
                            yPct: [9, 88, 93][i],
                            fontSizePct: [2.6, 3.4, 2.1][i],
                          },
                        ];
                    update({
                      fields: { ...fields, [k]: e.target.value },
                      textLayers: layers,
                    });
                  }}
                />
              </label>
            ))}
            <p>
              Use {"{brand}, {product}, {dimensions}"} in overlays. Batch values
              can override these defaults.
            </p>
          </details>
        </>
      )}
    </>
  );
}

export function LayerControls({
  layer,
  t,
  update,
  palette,
  select,
  selected,
}: {
  layer: TextLayer;
  t: ProductTemplate;
  update: Update;
  palette: BrandColor[];
  select: (v: string) => void;
  selected: string;
}) {
  const layers = t.textLayers;
  const i = layers.indexOf(layer);
  const change = (patch: Partial<TextLayer>) =>
    update({
      textLayers: layers.map((l) => (l === layer ? { ...l, ...patch } : l)),
    });
  function move(n: number) {
    const copy = layers.slice();
    copy.splice(i, 1);
    copy.splice(i + n, 0, layer);
    update({ textLayers: copy });
  }
  return (
    <>
      <div className="org-toolbar">
        <button
          className="org-chip"
          aria-pressed={selected === layer.id}
          onClick={() => select(selected === layer.id ? "" : layer.id)}
        >
          Drag text {i + 1}
        </button>
        <button
          className="org-chip"
          onClick={() => change({ locked: !layer.locked })}
        >
          {layer.locked ? "Unlock" : "Lock"}
        </button>
        <button
          className="org-chip"
          onClick={() =>
            update({
              textLayers: [
                ...layers,
                { ...layer, id: crypto.randomUUID(), locked: false },
              ],
            })
          }
        >
          Duplicate layer
        </button>
      </div>
      <details>
        <summary>Text position and typography</summary>
        <fieldset disabled={layer.locked}>
          {(
            [
              "xPct",
              "yPct",
              "fontSizePct",
              "rotation",
              "opacity",
              "letterSpacing",
              "lineHeight",
            ] as const
          ).map((k, j) => (
            <label key={k}>
              {
                [
                  "X %",
                  "Y %",
                  "Size %",
                  "Rotation",
                  "Opacity",
                  "Spacing",
                  "Line height",
                ][j]
              }
              <input
                type="number"
                min={[0, 0, 0.1, -360, 0, -10, 1][j]}
                max={[100, 100, 40, 360, 100, 100, 10][j]}
                step=".1"
                defaultValue={layer[k]}
                key={layer[k]}
                onBlur={(e) => {
                  if (e.target.value && e.target.validity.valid)
                    change({ [k]: e.target.valueAsNumber });
                  else e.target.value = String(layer[k]);
                }}
              />
            </label>
          ))}
          <label>
            Weight
            <select
              value={layer.fontWeight}
              onChange={(e) =>
                change({
                  fontWeight: +e.target.value as TextLayer["fontWeight"],
                })
              }
            >
              {[500, 600, 700].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Align
            <select
              value={layer.align}
              onChange={(e) =>
                change({ align: e.target.value as TextLayer["align"] })
              }
            >
              {["left", "center", "right"].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <div className="org-toolbar">
            {palette.map((c) => (
              <button
                key={c.id}
                className="org-chip"
                onClick={() => change({ color: c.hex })}
              >
                {c.name}
              </button>
            ))}
            <button
              className="org-chip"
              onClick={() => change({ xPct: 50, align: "center" })}
            >
              Center text
            </button>
            <button className="org-chip" disabled={!i} onClick={() => move(-1)}>
              Lower
            </button>
            <button
              className="org-chip"
              disabled={i === layers.length - 1}
              onClick={() => move(1)}
            >
              Raise
            </button>
          </div>
        </fieldset>
      </details>
    </>
  );
}
