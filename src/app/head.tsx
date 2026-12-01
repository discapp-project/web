export default function Head() {
  const discordComponentEmbed = {
    component: {
      type: 17, 
      accent_color: 11335333, 
      components: [
        {
          type: 9, 
          components: [
            {
              type: 10, 
              content: "**Discapp | All In One Toolkit**\nGet access to every tool on Discord as well as libraries to help make your life much easier!"
            }
          ],
          accessory: {
            type: 11, 
            media: {
              url: "https://discapp.org"
            }
          }
        },
        {
          type: 14 
        },
        {
          type: 1, 
          components: [
            {
              type: 2,
              style: 5,
              label: "Discord Server",
              url: "https://discord.gg/zRrTVfuAMN"
            },
            {
              type: 2,
              style: 5,
              label: "Docs",
              url: "https://docs.discapp.org"
            }
          ]
        }
      ]
    }
  };

  return (
    <>
      <script
        id="discord:component-embed"
        type="application/vnd.discord.component-embed+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(discordComponentEmbed),
        }}
      />
    </>
  );
}
