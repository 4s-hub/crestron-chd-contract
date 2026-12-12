# GitHub and npm setup

1. Create a dedicated empty GitHub repository with main as default. From the extracted folder in Windows CMD, run the following commands separately. Replace YOURNAME with the owner. Git for Windows must be installed. For an existing repository, copy these files into a clone instead and remove the old crcomlib.yml workflow. Keep the hidden .github folder.
   
   ```cmd
   git init -b main
   git add .
   git commit -m "Restore CHD source and add release workflow"
   git remote add origin https://github.com/YOURNAME/crestron-chd-contract.git
   git push -u origin main
   ```

2. Open Actions → Release CHD → Run workflow on main. Leave Publish unchecked. Inspect the logs. If the source and CrComLib are already current the workflow exits without a candidate.
3. Sign in to npm with the package maintainer account. Open crestron-chd-contract → Settings → Trusted publishing → GitHub Actions. Enter the exact owner, repository and publish.yml (filename only). Leave environment blank. Allow direct npm publish. No npm token is needed.
4. After reviewing the package and testing your CH5 panel, run again with Publish checked. Check the result with npm view crestron-chd-contract version.
5. To enable scheduled publishing add a repository variable AUTO_PUBLISH with value true under Settings → Secrets and variables → Actions → Variables. Delete it to pause. Daily check runs at 09:17 Riyadh time, subject to GitHub scheduling delays. Restrict repository write access to trusted maintainers. The workflow needs write access to main. If branch rules block pushes, use reviewed releases instead of weakening protections.

The workflow publishes a pending next patch first, including retries after a failed publish. Keep main release-ready. Once current, a new stable CrComLib 2.x version triggers a patch bump. Major changes and downgrades stop the run. Automated checks cover CLI and generated files only. Hardware compatibility and security reviews are manual. Enable GitHub Actions failure notifications in your account. Check scheduled runs periodically.

For local tests run npm ci, npm test and npm run build:contracts. Never commit npm credentials.
