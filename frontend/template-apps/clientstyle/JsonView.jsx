export default function JsonView({ body }) {
  return <pre className="json json--raw">{JSON.stringify(body, null, 2)}</pre>
}
