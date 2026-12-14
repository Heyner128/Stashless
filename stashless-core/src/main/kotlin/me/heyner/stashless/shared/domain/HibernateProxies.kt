package me.heyner.stashless.shared.domain

import org.hibernate.proxy.HibernateProxy

/** The entity's real class, looking through a Hibernate proxy. */
internal fun Any.effectiveClass(): Class<*> =
  if (this is HibernateProxy) hibernateLazyInitializer.persistentClass else javaClass
