import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from '@react-email/components'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>You've been invited to join {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>You've been invited</Heading>
        <Text style={text}>
          You've been invited to join{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>
          . Click the button below to accept the invitation and create your
          account.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Accept Invitation
        </Button>
        <Text style={footer}>
          If you weren't expecting this invitation, you can safely ignore this
          email.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail

const main = { backgroundColor: '#171018', fontFamily: "Georgia, 'Times New Roman', serif" }
const container = { padding: '32px 28px', backgroundColor: '#35202F', borderRadius: '18px', maxWidth: '540px' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#F1E7DF',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: '#E4D5CE',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const link = { color: 'inherit', textDecoration: 'underline' }
const button = {
  backgroundColor: '#B95D72',
  color: '#F1E7DF',
  fontSize: '14px',
  border: '1px solid #B95D72',
  borderRadius: '8px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#D8B56D', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #D8B56D !important; color: #171018 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #D8B56D !important; color: #171018 !important; }
  [data-ogsb] .dm-btn { background-color: #D8B56D !important; color: #171018 !important; }
`
