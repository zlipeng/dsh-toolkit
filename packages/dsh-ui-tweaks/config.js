/** Host configuration shared with the browser half through the synced Config refs. */

/** Defaults for the per-feature switches shown in the UI tweaks panel. */
export const DEFAULT_CONFIG = Object.freeze({
  hideHoverArchive: true,
  hideMore: false,
  goalTooltip: true,
})

/**
 * Declare the UI tweaks plugin configuration.
 * @param z - schemastery builder resolved by the Host entry.
 * @returns The Config schema. Volatile fields stay editable through dsh-settings and reach the client.
 */
export function defineConfig(z) {
  return z.object({
    hideHoverArchive: z.boolean().default(DEFAULT_CONFIG.hideHoverArchive).volatile()
      .description('Hide the archive and unarchive quick buttons on Session row hover while keeping the row menu actions.'),
    hideMore: z.boolean().default(DEFAULT_CONFIG.hideMore).volatile()
      .description('Hide the sidebar More button, including the actions inside its menu.'),
    goalTooltip: z.boolean().default(DEFAULT_CONFIG.goalTooltip).volatile()
      .description('Show the full goal objective in a dark tooltip when the goal bar truncates it.'),
  })
}
