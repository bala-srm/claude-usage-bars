# Usage bars for Claude Code

Two thin bars above the prompt showing your Claude plan usage: the 5-hour limit and the weekly limit. Each shows the percentage used, the percentage left and the time until it resets.

- Green below 60% used, amber from 60% to 85%, red above 85%
- Checks for new figures every 5 minutes
- Shows only the figures Claude Code itself reports, never estimates

You need a Claude subscription. The figures are those of Claude's last reply on that device, so they appear and change after Claude replies.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install bala-usage-bars --marketplace bala-srm/claude-usage-bars
```

Answer `y` to add the marketplace, then press Enter to install it for your user.

From a shell:

```
claude plugin install bala-usage-bars --marketplace bala-srm/claude-usage-bars
```

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, then **Add marketplace**, enter `bala-srm/claude-usage-bars`, then click **Add plugin**.

## Turn it off or on

The bars are on by default. Type `/bala-usage-bars off` to hide them, `/bala-usage-bars on` to show them, or `/bala-usage-bars` to switch. The choice is remembered on that device.
