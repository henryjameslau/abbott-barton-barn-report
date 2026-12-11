<script>
  import { onMount } from 'svelte';
  import snapshot from '$lib/data/population.json';

  const population = snapshot.profile.tables.find(table => table.key === 'population');
  const households = snapshot.profile.tables.find(table => table.key === 'households');
  const profileUrl = 'https://www.ons.gov.uk/visualisations/customprofiles/profile/#' +
    encodeURIComponent(btoa(JSON.stringify(snapshot.profile)));
  const retrievedDate = new Date(snapshot.retrievedAt).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
  let embedError = false;

  onMount(() => {
    let parent;
    let disposed = false;
    let script;

    function createEmbed() {
      if (disposed) return;
      parent = new window.pym.Parent('custom-profile', profileUrl, {
        title: 'ONS population, households and age profile for the barn catchment'
      });
    }

    if (window.pym) {
      createEmbed();
    } else {
      script = document.createElement('script');
      script.src = 'https://cdn.ons.gov.uk/vendor/pym/1.3.2/pym.min.js';
      script.onload = createEmbed;
      script.onerror = () => { embedError = true; };
      document.body.appendChild(script);
    }

    return () => {
      disposed = true;
      parent?.remove();
      script?.remove();
    };
  });
</script>

<section aria-labelledby="population-heading">
  <h2 id="population-heading">Catchment population</h2>
  <p>
    An estimated <strong>{population.data[0].toLocaleString('en-GB')} residents</strong>
    lived in the seven shaded output areas in mid-{population.range[0]}.
    Population and age figures use ONS mid-year estimates, compared with England.
    Household figures are from Census {households.range[0]}, not a current estimate.
  </p>
  <p>
    These are best-fit estimates for whole output areas, not an exact count within the blue boundary.
    Data refreshed on {retrievedDate} from
    <a href="https://www.ons.gov.uk/visualisations/customprofiles/">ONS Build a custom area profile</a>.
    <a href={profileUrl}>Open the full ONS profile</a>.
  </p>
  {#if embedError}
    <p role="alert">The ONS charts could not be loaded. Use the full profile link above to view them.</p>
  {/if}
  <div id="custom-profile"></div>
</section>
